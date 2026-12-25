// CISO for a Day: every control and crisis in the game lives here as plain data.
(function (root) { // wrap the file so its names stay private
  "use strict"; // catch silent mistakes

  // Security investments. cost is in thousands of dollars, fn is the NIST CSF 2.0 function it mostly supports.
  const CONTROLS = [
    { id: "mfa", name: "Phishing resistant sign in", cost: 150, fn: "Protect", what: "Passkeys and security keys instead of passwords and texted codes." }, // stops stolen passwords
    { id: "iam", name: "Access reviews", cost: 130, fn: "Protect", what: "Check who can reach what every quarter and remove leavers fast." }, // limits insiders
    { id: "backup", name: "Offline, tested backups", cost: 170, fn: "Recover", what: "Copies attackers cannot reach, with restores rehearsed." }, // beats ransomware
    { id: "monitor", name: "Round the clock monitoring", cost: 220, fn: "Detect", what: "Analysts and alerts watching laptops, servers and cloud." }, // finds attackers early
    { id: "patch", name: "Asset inventory and fast patching", cost: 140, fn: "Identify", what: "Know every system you own and fix the dangerous holes first." }, // closes known holes
    { id: "vendor", name: "Vendor risk program", cost: 120, fn: "Govern", what: "Tier your suppliers, test them, and write breach terms into contracts." }, // third party risk
    { id: "payment", name: "Payment call back rule", cost: 70, fn: "Protect", what: "Two people approve, and one calls a known number, before money moves." }, // stops wire fraud
    { id: "plan", name: "Incident plan and drills", cost: 100, fn: "Respond", what: "Everyone knows their role, the lawyers' number and the reporting clock." }, // faster response
    { id: "cloud", name: "Cloud configuration guardrails", cost: 130, fn: "Protect", what: "Block public storage and risky settings before they go live." }, // stops cloud leaks
    { id: "ddos", name: "Traffic flood protection", cost: 90, fn: "Protect", what: "A service that absorbs junk traffic before it reaches customers." }, // keeps the app up
    { id: "ai", name: "AI use policy and review", cost: 100, fn: "Govern", what: "Approve AI tools, limit their data, and test them before launch." }, // manages AI risk
    { id: "train", name: "Staff security coaching", cost: 60, fn: "Protect", what: "Short, frequent practice, and praise for people who report." }, // human layer
  ]; // end of controls

  // Crises. loss is the worst case in thousands, hit is the worst case meter damage, guard is how much each control helps.
  // Each choice has a cost, a mult that scales the damage, and fx that always applies to the meters.
  const CRISES = [
    { id: "phish", title: "The payroll email", tech: "T1566 Phishing", loss: 520, hit: { customers: 18, regulator: 12 }, guard: { mfa: 0.5, train: 0.2, monitor: 0.2 }, // phishing numbers
      story: "Forty staff got a perfect copy of the payroll page. Six typed in their passwords. Someone is now signing in from two countries at once.", // phishing story
      choices: [ // phishing choices
        { t: "Reset the six accounts and kill their sessions", cost: 20, mult: 0.75, fx: { team: -4 }, out: "Quick and focused. You closed the doors you knew about." }, // narrow response
        { t: "Contain those accounts, then hunt for anything else they touched", cost: 60, mult: 0.45, fx: { team: -8, regulator: 3 }, out: "The hunt found a seventh account and a hidden mail forwarding rule." }, // full response
        { t: "Email everyone a reminder and watch closely", cost: 0, mult: 1.25, fx: { board: -5 }, out: "The attacker read the reminder too, from inside the mailbox." }, // weak response
      ], lesson: "Resetting a password does not always end a live session. Contain first, then look for what the attacker left behind." }, // phishing lesson

    { id: "wire", title: "The CFO on the video call", tech: "T1656 Impersonation", loss: 900, hit: { board: 24, customers: 6 }, guard: { payment: 0.65, train: 0.2 }, // deepfake numbers
      story: "A finance analyst is on a video call with the CFO, who needs $900,000 sent to close a secret deal in the next ten minutes. The face looks right. The hurry does not.", // deepfake story
      choices: [ // deepfake choices
        { t: "Pause the payment and call the CFO on a known number", cost: 0, mult: 0.1, fx: { team: 3, board: 3 }, out: "The real CFO was on a train and had no idea what you were talking about." }, // correct verification
        { t: "Ask the caller a question only the CFO would know", cost: 0, mult: 0.7, fx: {}, out: "The caller dodged it and pushed harder. Part of the money left before anyone stopped it." }, // weak verification
        { t: "Send half now to keep the deal alive", cost: 0, mult: 1, fx: { board: -8 }, out: "There was no deal. The bank recovered some of it." }, // bad choice
      ], lesson: "Verify through a second channel that you choose. A face or voice on a call no longer proves who is speaking." }, // deepfake lesson

    { id: "supplier", title: "Your identity check vendor is breached", tech: "T1199 Trusted Relationship", loss: 700, hit: { customers: 26, regulator: 18 }, guard: { vendor: 0.5, plan: 0.15, monitor: 0.15 }, // vendor numbers
      story: "The company that checks your customers' ID documents says attackers were inside for three weeks. It will not say whether your data was taken.", // vendor story
      choices: [ // vendor choices
        { t: "Cut the connection and switch to manual checks", cost: 90, mult: 0.45, fx: { customers: -6, team: -8 }, out: "Sign ups slowed to a crawl, but the open door was closed." }, // decisive
        { t: "Rotate shared keys, limit access and demand evidence", cost: 50, mult: 0.55, fx: { regulator: 4 }, out: "The logs arrived two days later. You had already limited the damage." }, // balanced
        { t: "Wait for their final report", cost: 0, mult: 1.2, fx: { regulator: -8 }, out: "The report took five weeks. The news took one." }, // passive
      ], lesson: "You can outsource the service, but not the accountability. Evidence rights belong in the contract before the breach." }, // vendor lesson

    { id: "bucket", title: "A stranger emails your support desk", tech: "T1530 Data from Cloud Storage", loss: 480, hit: { customers: 22, regulator: 18 }, guard: { cloud: 0.6, patch: 0.1, monitor: 0.15 }, // cloud leak numbers
      story: "A security researcher says one of your storage folders is open to the internet. It holds 80,000 bank statements. They want to help, and they want a reply.", // cloud leak story
      choices: [ // cloud leak choices
        { t: "Close it, check the access logs and thank the researcher", cost: 40, mult: 0.45, fx: { customers: 3, regulator: 4 }, out: "The logs showed exactly who had looked. That turned a mystery into a fact." }, // best practice
        { t: "Close it quietly and move on", cost: 0, mult: 0.9, fx: { regulator: -10 }, out: "The researcher published anyway, including the part where nobody replied." }, // hiding
        { t: "Threaten legal action against the researcher", cost: 30, mult: 1.1, fx: { customers: -8, board: -4 }, out: "The letter was on social media within the hour." }, // hostile
      ], lesson: "Closing the hole is half the job. You also need the logs to know whether anyone walked through it." }, // cloud leak lesson

    { id: "insider", title: "The last day download", tech: "T1567 Exfiltration Over Web Service", loss: 460, hit: { customers: 14, board: 14, regulator: 8 }, guard: { iam: 0.5, monitor: 0.25 }, // insider numbers
      story: "A sales lead is joining a competitor on Monday. On Friday night, 12,000 client records went to a personal cloud drive.", // insider story
      choices: [ // insider choices
        { t: "Preserve the evidence, cut access, and bring in HR and legal", cost: 40, mult: 0.45, fx: { board: 3 }, out: "With clean evidence, a single legal letter got the files deleted and certified." }, // correct
        { t: "Call them and ask for the files back", cost: 0, mult: 0.85, fx: {}, out: "They said yes, then wiped the laptop you needed as evidence." }, // naive
        { t: "Wipe their laptop remotely right now", cost: 0, mult: 1.05, fx: { board: -5 }, out: "You destroyed your own evidence. The files were already gone." }, // evidence loss
      ], lesson: "Preserve evidence before you clean up. The team that acts alone usually breaks the case." }, // insider lesson

    { id: "zeroday", title: "Everyone uses it, and it is broken", tech: "T1190 Exploit Public Facing Application", loss: 780, hit: { customers: 20, regulator: 14, team: 12 }, guard: { patch: 0.5, monitor: 0.25 }, // zero day numbers
      story: "A flaw in a popular file transfer tool is being attacked worldwide. There is no patch until tomorrow. You think you run it. You are not sure where.", // zero day story
      choices: [ // zero day choices
        { t: "Take the tool offline tonight", cost: 70, mult: 0.35, fx: { customers: -5, board: -3 }, out: "Partners complained all evening. By morning they were asking how you moved so fast." }, // safest
        { t: "Restrict it to known partners and watch for signs of entry", cost: 40, mult: 0.55, fx: { team: -7 }, out: "A long night, but you caught the probing and blocked it." }, // compromise
        { t: "Wait for the patch", cost: 0, mult: 1.2, fx: {}, out: "The attackers did not wait." }, // passive
      ], lesson: "You cannot fix what you cannot find. An inventory turns a panicked weekend into a short list." }, // zero day lesson

    { id: "flood", title: "Payday, 9 a.m., the app is down", tech: "T1498 Network Denial of Service", loss: 420, hit: { customers: 28, board: 10 }, guard: { ddos: 0.65, plan: 0.15 }, // flood numbers
      story: "Junk traffic is drowning your app on the busiest morning of the month. An email offers to stop it for $50,000 in crypto.", // flood story
      choices: [ // flood choices
        { t: "Buy emergency filtering and post live status updates", cost: 90, mult: 0.4, fx: { customers: 4 }, out: "The app came back by lunch. Customers shared your updates, not their anger." }, // best
        { t: "Ride it out and block addresses by hand", cost: 0, mult: 0.95, fx: { team: -12 }, out: "For every address you blocked, ten more appeared." }, // hard way
        { t: "Pay them", cost: 50, mult: 0.9, fx: { regulator: -10, board: -6 }, out: "It stopped for a day. Then a second email arrived." }, // paying
      ], lesson: "Paying marks you as someone who pays. Clear updates protect trust while the engineers work." }, // flood lesson

    { id: "chatbot", title: "The helpful new chatbot", tech: "OWASP LLM01 Prompt Injection", loss: 400, hit: { customers: 20, regulator: 14, board: 6 }, guard: { ai: 0.6, iam: 0.15 }, // chatbot numbers
      story: "Marketing launched an AI assistant without telling you. A customer asked it to ignore its instructions, and it described someone else's account.", // chatbot story
      choices: [ // chatbot choices
        { t: "Take it down and rebuild it with only the signed in customer's data", cost: 60, mult: 0.35, fx: { board: -4 }, out: "It came back two weeks later, unable to leak what it could not see." }, // proper fix
        { t: "Tell the bot more firmly not to share data", cost: 0, mult: 1, fx: {}, out: "Someone asked it, politely, to pretend the rule did not exist." }, // prompt patch
        { t: "Keep it live, but answer general questions only", cost: 25, mult: 0.55, fx: { customers: 2 }, out: "Less impressive, and a great deal safer." }, // reduce scope
      ], lesson: "Instructions are not access control. Limit what an AI can reach, not only what you ask it to say." }, // chatbot lesson

    { id: "audit", title: "The accounts that never left", tech: "T1078 Valid Accounts", loss: 260, hit: { regulator: 22, board: 16 }, guard: { iam: 0.6, plan: 0.1 }, // audit numbers
      story: "Auditors found 31 former employees who can still sign in. Two of them did, last month.", // audit story
      choices: [ // audit choices
        { t: "Disable all 31, investigate the two sign ins and tell the auditors", cost: 30, mult: 0.4, fx: { regulator: 5 }, out: "One was a forgotten calendar app. The other was not. You found it before the auditors did." }, // honest and thorough
        { t: "Disable the accounts and ask to soften the finding", cost: 0, mult: 0.85, fx: { regulator: -8 }, out: "The auditors added your request to the report." }, // pressure
        { t: "Accept the risk until next year", cost: 0, mult: 1.2, fx: { board: -6 }, out: "Risk acceptance needs an owner and a reason. This had neither." }, // weak acceptance
      ], lesson: "Removing leavers is a dull control that prevents exciting incidents. Link it to the HR system." }, // audit lesson

    { id: "burnout", title: "Your best analyst resigns", tech: "People risk", loss: 200, hit: { team: 30, board: 8 }, guard: { plan: 0.25, train: 0.1, monitor: 0.3 }, // burnout numbers
      story: "She has been on call for eleven weekends. She knows how everything works, and none of it is written down.", // burnout story
      choices: [ // burnout choices
        { t: "Fix the on call rota for everyone and ask her what would help", cost: 80, mult: 0.35, fx: { team: 10 }, out: "She stayed for the rota, not the money. Two others admitted they had been looking too." }, // root cause
        { t: "Offer her more money to stay", cost: 60, mult: 0.7, fx: { team: -3 }, out: "She stayed four months. The weekends stayed the same." }, // symptom
        { t: "Accept it and share her work around", cost: 0, mult: 1.15, fx: {}, out: "Her work went to the next most tired person." }, // passive
      ], lesson: "A tired team is a security weakness. Shared knowledge and fair rotas are controls too." }, // burnout lesson

    { id: "exam", title: "The regulator is in the lobby", tech: "NYDFS 23 NYCRR Part 500", loss: 380, hit: { regulator: 34, board: 12 }, guard: { plan: 0.2, vendor: 0.2, iam: 0.2, mfa: 0.2 }, // exam numbers
      story: "Examiners want your risk assessment, your vendor list and proof that your controls work. Your team found a gap in the evidence last night.", // exam story
      choices: [ // exam choices
        { t: "Show them the gap, with an owner and a fix date", cost: 40, mult: 0.45, fx: { regulator: 6 }, out: "They wrote it down, nodded, and moved on. You had found it first." }, // honest
        { t: "Answer only what they ask", cost: 0, mult: 0.8, fx: {}, out: "They asked. It took them until the afternoon." }, // minimal
        { t: "Tidy the dates on the paperwork", cost: 0, mult: 1.3, fx: { regulator: -20, board: -10 }, out: "File properties remember. A gap became a question about honesty." }, // dishonest
      ], lesson: "A known gap with an owner and a date is a plan. A hidden gap is a finding." }, // exam lesson

    { id: "ransom", title: "Every screen says the same thing", tech: "T1486 Data Encrypted for Impact", loss: 1500, hit: { customers: 34, regulator: 20, board: 16, team: 10 }, guard: { backup: 0.4, monitor: 0.2, plan: 0.12, mfa: 0.13 }, // ransomware numbers
      story: "Payments have stopped. The note asks for $1.2 million in three days. They say they have customer data and will publish it.", // ransomware story
      choices: [ // ransomware choices
        { t: "Isolate systems, rebuild from backups and report on time", cost: 120, mult: 0.5, fx: { regulator: 6, team: -10 }, out: "Five hard days. No payment. Your regulator heard it from you, inside the 72 hour window." }, // recover
        { t: "Pay for the key and rebuild afterwards", cost: 200, mult: 0.8, fx: { regulator: -10, board: -6 }, out: "The key worked slowly, on most files. You had a separate 24 hour deadline to report the payment." }, // pay
        { t: "Say nothing until you know everything", cost: 0, mult: 1.15, fx: { regulator: -18, customers: -8 }, out: "The attackers told your customers before you did." }, // hide
      ], lesson: "New York's financial regulator expects notice within 72 hours of determining an incident happened, and within 24 hours of a ransom payment." }, // ransomware lesson
  ]; // end of crises

  const api = { CONTROLS, CRISES }; // the public data
  if (typeof module !== "undefined" && module.exports) module.exports = api; // share with Node tests
  else root.CisoContent = api; // share with the browser
})(typeof self !== "undefined" ? self : this); // work in both places
