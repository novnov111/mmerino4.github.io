/* mustang.js | Midnight Mustang Mobile Detailing
   One script shared by every page. Each feature first checks that its elements
   exist on the current page, so loading this file everywhere never causes errors.

   Dynamic features:
     1. Testimonial slideshow ........ index.html
     2. Live quote builder ........... services.html
     3. "Are we open?" banner ........ hours.html (plus today's row highlighted)
     4. Booking drop-off times + summary . booking.html

   Written with help from Claude (AI); every function was read through and tested on the site. */

/* ------------------------------------------------------------------
   Shared data: the weekly schedule, used by the hours AND booking pages.
   Index = day of the week (0 = Sunday). Hours use a 24-hour clock, and a
   closing time over 24 means "after midnight" (25 = 1 AM, 27 = 3 AM).
   ------------------------------------------------------------------ */
const WEEKLY_HOURS = [
    null,                       // Sunday: closed
    { open: 19, close: 25 },    // Monday
    { open: 19, close: 25 },    // Tuesday
    { open: 19, close: 25 },    // Wednesday
    { open: 19, close: 25 },    // Thursday
    { open: 19, close: 27 },    // Friday
    { open: 19, close: 27 }     // Saturday
];

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Turns an hour like 19 or 25 into "7:00 PM" or "1:00 AM".
function formatHour(hour) {
    const clockHour = hour % 24;
    const suffix = clockHour < 12 ? "AM" : "PM";
    let displayHour = clockHour % 12;
    if (displayHour === 0) {
        displayHour = 12;
    }
    return displayHour + ":00 " + suffix;
}

/* ------------------------------------------------------------------
   1. Testimonial slideshow (index.html)
   Prev/Next buttons cycle through reviews; it also advances on its own
   every 7 seconds until a visitor clicks a button.
   ------------------------------------------------------------------ */
function setupTestimonials() {
    const quoteText = document.getElementById("testimonial-quote");
    const quoteAuthor = document.getElementById("testimonial-author");
    const counter = document.getElementById("testimonial-count");
    const prevButton = document.getElementById("prev-review");
    const nextButton = document.getElementById("next-review");

    if (!quoteText || !quoteAuthor || !counter || !prevButton || !nextButton) {
        return; // not on the home page
    }

    const reviews = [
        { text: "I came in for a wash and wax and left with a clean car and my first tournament win. Best Friday night in months.", author: "Dana R., Plaza Midwood" },
        { text: "I work days, so a shop that opens at 7 PM is perfect. Two games of chess and my SUV looked brand new.", author: "Marcus T., University City" },
        { text: "The Bishop Interior got three years of dog hair out of my back seat. The Monday lesson got me hooked on chess.", author: "Priya S., Matthews" },
        { text: "Finally, a waiting room I don't want to leave. I've started booking details just to come play.", author: "Jordan L., South End" },
        { text: "Won Checkmate & Wax and got a free ceramic coating. My car has never been this shiny, and neither has my ego.", author: "Elena G., Concord" }
    ];

    let currentIndex = 0;

    function showReview(index) {
        // wrap around so "Next" on the last review goes back to the first
        currentIndex = (index + reviews.length) % reviews.length;
        quoteText.textContent = reviews[currentIndex].text;
        quoteAuthor.textContent = reviews[currentIndex].author;
        counter.textContent = "Review " + (currentIndex + 1) + " of " + reviews.length;
    }

    const autoAdvance = setInterval(function () {
        showReview(currentIndex + 1);
    }, 7000);

    prevButton.addEventListener("click", function () {
        clearInterval(autoAdvance); // visitor took control, so stop auto-rotating
        showReview(currentIndex - 1);
    });

    nextButton.addEventListener("click", function () {
        clearInterval(autoAdvance);
        showReview(currentIndex + 1);
    });
}

/* ------------------------------------------------------------------
   2. Live quote builder (services.html)
   Recalculates the price whenever the vehicle size, package, or extras change:
   (package price x size multiplier) + extras.
   ------------------------------------------------------------------ */
function setupQuoteBuilder() {
    const quoteForm = document.getElementById("quote-form");
    const totalOutput = document.getElementById("quote-total");
    const detailsOutput = document.getElementById("quote-details");

    if (!quoteForm || !totalOutput || !detailsOutput) {
        return; // not on the services page
    }

    const sizeSelect = document.getElementById("vehicle-size");

    function updateQuote() {
        const sizeMultiplier = Number(sizeSelect.value);
        const sizePhrase = sizeSelect.options[sizeSelect.selectedIndex].dataset.phrase; // e.g. "an SUV or pickup truck"

        const chosenPackage = quoteForm.querySelector("input[name='package']:checked");
        const packagePrice = chosenPackage ? Number(chosenPackage.value) : 0;
        const packageName = chosenPackage ? chosenPackage.dataset.label : "No package";

        let extrasTotal = 0;
        const extraNames = [];
        quoteForm.querySelectorAll("input[name='extra']:checked").forEach(function (extraBox) {
            extrasTotal += Number(extraBox.value);
            extraNames.push(extraBox.dataset.label);
        });

        // round to whole dollars so prices stay simple
        const total = Math.round(packagePrice * sizeMultiplier) + extrasTotal;

        totalOutput.textContent = "Estimated total: $" + total;

        let summary = packageName + " for " + sizePhrase;
        if (extraNames.length > 0) {
            summary += ", plus " + extraNames.join(", ");
        }
        detailsOutput.textContent = summary + ".";
    }

    // "change" fires for selects, radio buttons, and checkboxes inside the form
    quoteForm.addEventListener("change", updateQuote);
    updateQuote();
}

/* ------------------------------------------------------------------
   3. "Are we open?" banner (hours.html)
   Compares the visitor's current time to WEEKLY_HOURS, including the
   after-midnight part of the previous night's shift, and highlights today's row.
   ------------------------------------------------------------------ */
function setupOpenStatus() {
    const statusBanner = document.getElementById("open-status");

    if (!statusBanner) {
        return; // not on the hours page
    }

    const now = new Date();
    const today = now.getDay();
    const yesterday = (today + 6) % 7;
    const hourNow = now.getHours() + now.getMinutes() / 60;

    const tonight = WEEKLY_HOURS[today];
    const lastNight = WEEKLY_HOURS[yesterday];

    let message = "";
    let isOpen = false;

    if (lastNight && hourNow + 24 < lastNight.close) {
        // still inside last night's shift (for example, 1:30 AM on a Saturday morning)
        isOpen = true;
        message = "We're open right now, until " + formatHour(lastNight.close) + ". Boards are set up!";
    } else if (tonight && hourNow >= tonight.open) {
        isOpen = true;
        message = "We're open right now, until " + formatHour(tonight.close) + ". Boards are set up!";
    } else if (tonight) {
        message = "We open tonight at " + formatHour(tonight.open) + ".";
    } else {
        message = "Sunday is our night off. We're back Monday at " + formatHour(WEEKLY_HOURS[1].open) + ".";
    }

    statusBanner.textContent = message;
    statusBanner.classList.add(isOpen ? "status-open" : "status-closed");

    // highlight the row for today's date in the schedule table
    const todayRow = document.querySelector("tr[data-day='" + today + "']");
    if (todayRow) {
        todayRow.classList.add("today");
    }
}

/* ------------------------------------------------------------------
   4. Booking form (booking.html)
   - Blocks past dates.
   - Fills the drop-off time list based on the chosen night's hours
     (last drop-off is 2 hours before closing; Sundays have none).
   - On submit, shows a confirmation summary instead of leaving the page.
   ------------------------------------------------------------------ */
function setupBookingForm() {
    const bookingForm = document.getElementById("booking-form");
    const dateInput = document.getElementById("booking-date");
    const timeSelect = document.getElementById("booking-time");
    const note = document.getElementById("booking-note");
    const confirmationBox = document.getElementById("booking-confirmation");
    const confirmationText = document.getElementById("confirmation-text");

    if (!bookingForm || !dateInput || !timeSelect || !note || !confirmationBox || !confirmationText) {
        return; // not on the booking page
    }

    // Build "YYYY-MM-DD" for today in local time, so past nights can't be picked.
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    dateInput.min = now.getFullYear() + "-" + month + "-" + day;

    // Read the date input as a local date (new Date("2026-12-01") would use UTC and can shift the day).
    function chosenDate() {
        const parts = dateInput.value.split("-");
        if (parts.length !== 3) {
            return null;
        }
        return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    }

    function fillTimeSlots() {
        timeSelect.replaceChildren();
        const date = chosenDate();

        if (!date) {
            timeSelect.append(new Option("Pick a night first", ""));
            note.textContent = "Choose a night to see open drop-off times.";
            return;
        }

        const hours = WEEKLY_HOURS[date.getDay()];
        if (!hours) {
            timeSelect.append(new Option("Closed that night", ""));
            note.textContent = "Sunday is our night off. Please choose another night.";
            return;
        }

        timeSelect.append(new Option("Choose a drop-off time", ""));
        for (let hour = hours.open; hour <= hours.close - 2; hour++) {
            const label = formatHour(hour) + (hour >= 24 ? " (after midnight)" : "");
            timeSelect.append(new Option(label, label));
        }
        note.textContent = DAY_NAMES[date.getDay()] + " shift: " + formatHour(hours.open) + " to " + formatHour(hours.close) + ".";
    }

    dateInput.addEventListener("change", fillTimeSlots);

    bookingForm.addEventListener("submit", function (event) {
        event.preventDefault(); // this demo has no server, so show the summary on the page instead

        if (!bookingForm.checkValidity()) {
            bookingForm.reportValidity();
            return;
        }

        const date = chosenDate();
        const nightName = date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
        const reference = "MM-" + Math.floor(1000 + Math.random() * 9000);

        confirmationText.textContent =
            "Thanks, " + document.getElementById("customer-name").value.trim() + "! " +
            "Your " + document.getElementById("booking-package").value + " for the " +
            document.getElementById("vehicle-model").value.trim() + " is requested for " +
            nightName + ", drop-off at " + timeSelect.value + ". " +
            "Lounge plan: " + document.getElementById("lounge-plan").value + ". " +
            "We'll text " + document.getElementById("customer-phone").value.trim() +
            " to confirm. Your reference number is " + reference + ".";

        confirmationBox.hidden = false;
        confirmationBox.scrollIntoView({ behavior: "smooth" });
        bookingForm.reset();
        fillTimeSlots();
    });
}

/* Run every feature; each one quietly skips pages it doesn't belong to. */
setupTestimonials();
setupQuoteBuilder();
setupOpenStatus();
setupBookingForm();
