// Classmate Gallery: pulls every introduction from the API and builds cards.
// Written so nothing ever throws or logs red in the console: missing fields
// are skipped, bad images are hidden, and a failed fetch shows a message.

const API_URL = "https://intro-form.tommyhost.ing/";

let classmates = [];   // cleaned-up list of everyone, built once after the fetch

// Safely read a text field; returns "" if it's missing or not a string.
function text(value) {
    if (typeof value === "string") {
        return value.trim();
    }
    return "";
}

// Turn one raw API record into a simple object we can use.
function cleanRecord(username, record) {
    const data = (record && typeof record.introductionData === "object" && record.introductionData) || {};
    const first = text(data.firstName);
    const middle = text(data.middleName);
    const last = text(data.lastName);

    let fullName = [first, middle, last].filter(Boolean).join(" ");
    if (fullName === "") {
        fullName = username;
    }

    return {
        username: username,
        first: first || username,
        last: last,
        fullName: fullName,
        nickname: text(data.nickname),
        adjective: text(data.adjectives),
        animal: text(data.animal),
        img: text(data.img),
        caption: text(data.caption),
        quote: text(data.quote).replace(/^["“”]+|["“”]+$/g, ""),   // strip any quote marks they typed
        quoteAuthor: text(data.quoteAuthor),
        site: text(record && record.baseSiteUrl),
        updated: text(record && record.lastUpdated)
    };
}

// Only use images that are real data/http URLs, so the browser never logs an error.
function isUsableImage(src) {
    return src.startsWith("data:image/") || src.startsWith("https://") || src.startsWith("http://");
}

// "anabolic orangutan" style tagline, with "a" / "an" handled.
function tagline(person) {
    const phrase = [person.adjective, person.animal].filter(Boolean).join(" ");
    if (phrase === "") {
        return "";
    }
    const article = /^[aeiou]/i.test(phrase) ? "an" : "a";
    return "Describes themselves as " + article + " " + phrase.toLowerCase() + ".";
}

function formatDate(isoString) {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) {
        return "";
    }
    return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

// Build one card element for a classmate.
function buildCard(person) {
    const card = document.createElement("article");
    card.className = "gallery-card";

    if (isUsableImage(person.img)) {
        const picture = document.createElement("img");
        picture.src = person.img;
        picture.alt = person.caption || ("Photo of " + person.fullName);
        picture.loading = "lazy";
        picture.addEventListener("error", function () {
            picture.remove();   // quietly drop images that can't be decoded
        });
        card.append(picture);
    }

    const name = document.createElement("h3");
    name.className = "gallery-name";
    name.textContent = person.fullName;
    card.append(name);

    if (person.nickname !== "") {
        const nick = document.createElement("p");
        nick.className = "gallery-nickname";
        nick.textContent = "aka “" + person.nickname + "”";
        card.append(nick);
    }

    const tag = tagline(person);
    if (tag !== "") {
        const desc = document.createElement("p");
        desc.textContent = tag;
        card.append(desc);
    }

    if (person.quote !== "") {
        const saying = document.createElement("blockquote");
        saying.className = "gallery-quote";
        const words = document.createElement("p");
        words.textContent = "“" + person.quote + "”";
        saying.append(words);
        if (person.quoteAuthor !== "") {
            const who = document.createElement("p");
            who.textContent = "— " + person.quoteAuthor;
            saying.append(who);
        }
        card.append(saying);
    }

    if (person.site.startsWith("http")) {
        const link = document.createElement("a");
        link.href = person.site;
        link.textContent = "Visit " + person.first + "'s site";
        link.target = "_blank";
        link.rel = "noopener";
        card.append(link);
    }

    const when = formatDate(person.updated);
    if (when !== "") {
        const stamp = document.createElement("p");
        stamp.className = "gallery-updated";
        stamp.textContent = "Updated " + when;
        card.append(stamp);
    }

    return card;
}

// Apply the search box + sort dropdown and redraw the cards.
function render() {
    const cardBox = document.getElementById("gallery-cards");
    const status = document.getElementById("gallery-status");
    const query = document.getElementById("gallery-search").value.trim().toLowerCase();
    const sortBy = document.getElementById("gallery-sort").value;

    let shown = classmates.filter(function (person) {
        const haystack = (person.fullName + " " + person.nickname + " " + person.animal).toLowerCase();
        return haystack.includes(query);
    });

    shown.sort(function (a, b) {
        if (sortBy === "first") {
            return a.first.localeCompare(b.first);
        }
        if (sortBy === "last") {
            return a.last.localeCompare(b.last);
        }
        if (sortBy === "animal") {
            return a.animal.localeCompare(b.animal);
        }
        // newest first; ISO timestamps sort correctly as text
        return b.updated.localeCompare(a.updated);
    });

    cardBox.replaceChildren();
    shown.forEach(function (person) {
        // one odd entry should never stop everyone else's card from showing
        try {
            cardBox.append(buildCard(person));
        } catch (skip) {
            // skip this classmate quietly
        }
    });

    status.textContent = "Showing " + shown.length + " of " + classmates.length + " classmates.";
}

// Count how many people chose each animal and list them, most popular first.
function renderZoo() {
    const counts = {};
    classmates.forEach(function (person) {
        if (person.animal === "") {
            return;
        }
        // Normalize "orangutan" / "Orangutan " into one bucket
        const key = person.animal.charAt(0).toUpperCase() + person.animal.slice(1).toLowerCase();
        counts[key] = (counts[key] || 0) + 1;
    });

    const list = document.getElementById("gallery-zoo-list");
    list.replaceChildren();

    Object.keys(counts)
        .sort(function (a, b) {
            return counts[b] - counts[a] || a.localeCompare(b);
        })
        .forEach(function (animal) {
            const item = document.createElement("li");
            item.textContent = animal + ": " + counts[animal];
            list.append(item);
        });
}

// Show one random classmate in a larger card at the top.
function spotlight() {
    if (classmates.length === 0) {
        return;
    }
    const person = classmates[Math.floor(Math.random() * classmates.length)];
    const box = document.getElementById("gallery-spotlight");
    const heading = document.createElement("h3");   // the spotlight div gets its heading here
    heading.textContent = "Spotlight";
    box.replaceChildren(heading, buildCard(person));
    box.hidden = false;
}

async function loadGallery() {
    const status = document.getElementById("gallery-status");
    let all;

    // Step 1: download the data. Problems here are network/server problems.
    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            status.textContent = "Couldn't load introductions (server said " + response.status + "). Try refreshing.";
            return;
        }
        all = await response.json();
    } catch (problem) {
        // Shown on the page instead of the console so nothing red appears.
        status.textContent = "Couldn't reach the class server (" + problem.message + "). Try refreshing.";
        return;
    }

    // Step 2: build the page. Problems here are code problems, reported separately.
    try {
        classmates = [];
        for (const username in all) {
            try {
                classmates.push(cleanRecord(username, all[username]));
            } catch (skip) {
                // skip an entry that can't be read
            }
        }
        render();
        renderZoo();
    } catch (problem) {
        status.textContent = "Loaded " + classmates.length + " introductions but couldn't draw them (" + problem.message + ").";
    }
}

document.getElementById("gallery-search").addEventListener("input", render);
document.getElementById("gallery-sort").addEventListener("change", render);
document.getElementById("gallery-spotlight-btn").addEventListener("click", spotlight);

loadGallery();