# Planner 2027

A life and study planner that installs on Android and computers, works offline and keeps all data on the device.

- No build step and no outside services: plain HTML, CSS and JavaScript.
- Records are stored in the browser of each device. Devices do not sync; use **Settings, Save a backup** and **Import a file** to copy data across.
- Never commit backup or starter files here: they hold personal records.

**Install.** Android, Chrome: menu, then *Install app* or *Add to Home screen*. Computer, Chrome or Edge: install icon in the address bar.

**Release.** Change the files, raise `VERSION` in `sw.js`, push to `main`.
Course pages are Markdown files in `data/courses/`, named after the ids in `js/courses.js`.
