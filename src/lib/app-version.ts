export const APP_VERSION = "1.8.11";

export const CHANGELOG: {
  version: string;
  date: string;
  items: string[];
}[] = [
  {
    version: "1.8.11",
    date: "31 Dec 2026",
    items: ["Savings adds up every investment, by where it went and by month."],
  },
  {
    version: "1.8.10",
    date: "12 Dec 2026",
    items: ["Tapping a payment type lists that month’s spending."],
  },
  {
    version: "1.8.9",
    date: "9 Dec 2026",
    items: ["Insights shows spent and balance, split into cash and bank."],
  },
  {
    version: "1.8.8",
    date: "29 Nov 2026",
    items: [
      "The year is a grid of month cards. Darker days spent more.",
      "View opens that month on the same page.",
    ],
  },
  {
    version: "1.8.7",
    date: "29 Nov 2026",
    items: ["Home compares this month’s spending with last month."],
  },
  {
    version: "1.8.6",
    date: "27 Nov 2026",
    items: ["Insights uses the same month and year layout as the calendar."],
  },
  {
    version: "1.8.5",
    date: "14 Nov 2026",
    items: ["A selected day shows how much was spent beside the entry count."],
  },
  {
    version: "1.8.4",
    date: "13 Nov 2026",
    items: [
      "Hiding the balance turns the amounts into dots.",
      "Expense, income, auto pay, and search sit under the balance.",
      "Calendar and this week use taller day cells. Yearly stays on the calendar page.",
    ],
  },
  {
    version: "1.8.3",
    date: "7 Nov 2026",
    items: [
      "Add sits beside the glass bar. Changing tabs no longer fades the page under it.",
    ],
  },
  {
    version: "1.8.2",
    date: "5 Nov 2026",
    items: [
      "The bottom bar is glass, with a soft blur behind it.",
    ],
  },
  {
    version: "1.8.1",
    date: "4 Nov 2026",
    items: [
      "Back and swipe-down close a sheet in place. They no longer feel like changing pages.",
      "Daily spend shows the days so far, instead of a thin strip at the start of the month.",
    ],
  },
  {
    version: "1.8.0",
    date: "30 Oct 2026",
    items: [
      "An expense can remember a place. Search the map, or use this phone.",
      "Profile chooses Off, Ask each time, or Always use this phone. Older entries stay as they are.",
      "The entry sheet stays on the bottom after the keyboard or the map closes.",
    ],
  },
  {
    version: "1.7.0",
    date: "22 Oct 2026",
    items: [
      "Search notes, categories, and amounts.",
      "Rename or remove a category you created. Removed entries move to Other.",
      "Auto pays can be weekly, yearly, or a salary coming in.",
      "Optional category caps, a year view on Insights, and a CSV download.",
      "Calendar has a year view, same as Insights.",
      "Search field and the expense switch stay inside their frames.",
      "The backup guide explains CSV as well as JSON.",
    ],
  },
  {
    version: "1.6.1",
    date: "13 Oct 2026",
    items: [
      "About and the backup guide open again from Profile.",
    ],
  },
  {
    version: "1.6.0",
    date: "12 Oct 2026",
    items: [
      "Make your own expense and income categories. Auto pays use them too.",
      "Investments is a built-in category, shown in yellow instead of red.",
      "Insights can move to earlier months.",
    ],
  },
  {
    version: "1.5.0",
    date: "8 Oct 2026",
    items: [
      "Tap a category in Insights to see that month’s entries.",
      "The phone back button closes an open sheet before leaving the page.",
    ],
  },
  {
    version: "1.4.0",
    date: "7 Oct 2026",
    items: [
      "Home balance card starts blurred. Tap the eye to show or hide amounts.",
    ],
  },
  {
    version: "1.3.0",
    date: "6 Oct 2026",
    items: [
      "New Paperwork mark — light and dark variants in the app and on the home screen.",
      "Weekly backup reminder. Pick the day in Profile; download when it shows up.",
      "Guide for backing up and restoring from a JSON file.",
    ],
  },
  {
    version: "1.2.0",
    date: "1 Oct 2026",
    items: [
      "Privacy policy — agree on first run, read anytime from Profile.",
      "Profile is a sheet. Drag any sheet down from the top to close it.",
    ],
  },
  {
    version: "1.1.0",
    date: "27 Sep 2026",
    items: [
      "Install as Paperwork on the home screen.",
      "Works offline after the first visit. Later pushes still show up when you’re online.",
    ],
  },
  {
    version: "1.0.0",
    date: "26 Sep 2026",
    items: [
      "Auto pays for UPI mandates, SIPs, and loans, with an optional last date.",
      "Export and import the ledger to move between devices.",
      "About page.",
      "First public release: empty-start onboarding, calendar, insights, theme, and a local ledger.",
    ],
  },
];
