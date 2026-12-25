# Rent Is Due

**30 days in New York on an intern salary. Have $1,650 on day 30.**

A short, funny browser game about money. Make one choice a day and keep your cash, energy, joy and job alive until rent is due.

[Play it here](https://sarmishta16.github.io/sarmishta16/rent-is-due/)

* 41 different days, and some only happen because of what you did earlier
* Every month has a number, so a friend can play exactly the same month as you
* Difficulty was tuned by simulating 2,000 months for each of five play styles

The rules live in `engine.js`, the story in `content.js` and the screen in `app.js`. There are no frameworks and no build step.

```bash
node --test tests/engine.test.js
node tests/balance.js
```

Made with AI assisted development. All people, prices and rats are fictional.
