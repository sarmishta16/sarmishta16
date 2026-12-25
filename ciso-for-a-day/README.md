# CISO for a Day

**Run security at a payments company for two years. One budget, one tired team, eight crises.**

![A lighthouse in a storm above a crisis decision](screenshot.png)

Security leaders rarely fail because they do not know what a control is. They fail because they cannot afford every control, the team is tired, and something is on fire. This browser game lets anyone feel that tradeoff in about ten minutes.

## How it plays

1. **Plan.** Three threats are on the radar and one is coming. Choose what to fund.
2. **Respond.** The crisis arrives. Pick one of three responses.
3. **Learn.** See the losses, what helped, what was missing, and the lesson.

Customers, the regulator, the board and your team each hold a trust meter. If one reaches zero, the game ends.

## Is it fair?

I tested the balance by simulating 2,000 games for each style of play.

| Style | Survives | Median score |
|---|---|---|
| Does nothing | 0% | 6 |
| Random clicks | 24% | 14 |
| Spends well, answers badly | 0% | 11 |
| Answers well, never invests | 11% | 13 |
| Thoughtful player | 100% | 70 |

You need both investment and judgment. Tools alone fail, and so do good instincts with no budget behind them. These checks run as automated tests.

## Under the hood

| File | Job |
|---|---|
| `content.js` | Every control and crisis, as plain data |
| `engine.js` | The rules, with no drawing code, so they can be tested |
| `app.js` | The screen |
| `tests/` | Rule tests and the balance simulator |

There are no frameworks and no build step. Each game has a company number, and the same number always gives the same crises, so two people can compare results.

## Run it

Open `index.html`, or run the tests with Node 22:

```bash
node --test tests/engine.test.js
node tests/balance.js 2000
```

## Sources and limits

Controls follow the six functions of NIST CSF 2.0. Attacks reference MITRE ATT&CK and the OWASP Top 10 for LLM applications. Reporting deadlines follow New York's 23 NYCRR Part 500. Dollar amounts and probabilities are game values, not industry statistics. Harborlight Pay is invented.
