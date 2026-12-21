# Cleaner tracking demo

A clickable demo of a scheduling and pay app for a small cleaning company. Everything in it is made-up sample data.

**Try it:** https://kenyaescareno-hue.github.io/cleaner-tracking-demo/

Use **View as** in the yellow bar to switch between the office and a cleaner. **Start over** resets the sample data.

## What it does

**Office**
- Weekly schedule of deep cleans, Airbnb turnovers and house cleans, including repeating cleans
- Hours each cleaner has clocked this week
- Client price, cleaner pay and what the business keeps
- Paying cleaners and invoices
- Clients with their door and closet codes

**Cleaners (phone view)**
- Address and door and closet codes for their own cleans
- Clock in and out, and fix their times if they forgot
- Checklist and photo reports
- A pay card showing what they're owed and when they get paid
- **Español / English** toggle
- **Easy reading** mode: a font made for easier reading, bigger text, one task at a time, and read-aloud

## How it's built

One file, `index.html`, in plain HTML, CSS and JavaScript, with no build step. Open it in a browser to run it. Data is saved only in that browser (localStorage). The sign-in screen is a demo, and passwords are not checked or kept.

## Not ready for real use

To run a real business on it, it would still need:
- a shared database
- real logins
- access rules, so each cleaner sees only their own cleans and codes
- private photo storage
