// Heist in Reverse: the museum floors, the tools you can buy and the thieves who visit.
(function (root) { // keep names private
  "use strict"; // catch silent mistakes
  // Tools. job is what the tool does for your defense.
  const TOOLS = { // prices are in thousands of dollars
    lock: { name: "Lock", cost: 40, job: "Delay", on: "DWE", tip: "Goes on a door, window or entrance. Slows a thief down." }, // buys time
    camera: { name: "Camera", cost: 70, job: "Detect", on: ".", turn: true, tip: "Watches a cone. About two seconds in view raises the alarm." }, // sees
    laser: { name: "Laser", cost: 80, job: "Detect", on: ".D", tip: "Raises the alarm the moment someone crosses it." }, // trips
    guard: { name: "Guard", cost: 160, job: "Respond", on: ".", turn: true, tip: "Walks a line, and chases anyone who is seen." }, // catches
    decoy: { name: "Decoy", cost: 90, job: "Deceive", on: ".", tip: "A fake masterpiece. Touching it calls the police silently, but they come slower. One a night." }, // tricks
  }; // end of tools

  // Floor plans. # wall, . floor, D door, W window, E entrance, A artwork, I where an insider starts.
  const NIGHTS = [ // six nights, each with a different kind of attacker
    { id: "first", name: "Opening night", budget: 280, guards: 1, police: 13, map: [ // night one
      "###W##########", "#.....#......#", "#.....D......#", "#.....#...A..#", "#.....#......#", "###D######D###", "#............#", "W............#", "#............#", "####D####D####", "#.......#....#", "####E#########"],
      thieves: [{ name: "Fingers", kind: "Opportunist", speed: 1.7, run: 2.3, scout: 0, fear: 0, pick: 1, nerve: 0.8, disarm: 0, fake: 0 }], // the thief
      intel: "Has never visited before. Takes the shortest way in and hopes for the best.", lesson: "Most attackers take the easy way in. Basic controls in the right place stop them.", hint: "Something has to notice him, and something has to slow him down." }, // teaching
    { id: "brick", name: "The loud one", budget: 340, guards: 1, police: 12, map: [ // night two
      "######W#######", "#............#", "#............#", "###D####D#####", "#....#.......#", "#....#..A....#", "#....D.......#", "#....#.......#", "###D####D#####", "#............W", "#............#", "######E#######"],
      thieves: [{ name: "Brick", kind: "Smash and grab", speed: 2.3, run: 2.9, scout: 0.3, fear: 0, pick: 0.45, nerve: 1.9, disarm: 0, fake: 0 }], // the thief
      intel: "Breaks locks in half the usual time and keeps going when alarms ring. Speed is the whole plan.", lesson: "Against a fast attack, early detection wins. Spot it at the edge, not beside the painting.", hint: "One lock will not stop Brick. Try catching the alarm at the way in, with several delays after it." }, // teaching
    { id: "hush", name: "The careful one", budget: 380, guards: 1, police: 13, map: [ // night three
      "####W####W####", "#......#.....#", "#......D.....#", "#......#.....#", "##D#######D###", "#....#.......#", "#....D...A...#", "#....#.......#", "##D#######D###", "#......D.....#", "#......#.....#", "###E##########"],
      thieves: [{ name: "Madame Hush", kind: "Patient expert", speed: 1.8, run: 2.6, scout: 1, fear: 5, pick: 0.8, nerve: 2, disarm: 3.5, fake: 0.0 }], // the thief
      intel: "Has studied every camera and laser you own, and will take the long way around to avoid them.", lesson: "A skilled attacker finds the gap you left. Make every route cost something, then use the gap as bait.", hint: "She walks where the cameras are not looking. That means you can choose where she walks." }, // teaching
    { id: "inside", name: "Someone you know", budget: 430, guards: 1, police: 12, map: [ // night four
      "#######W######", "#.....#......#", "#..I..D......#", "#.....#......#", "###D#####D####", "#............#", "#............#", "###D#####D####", "#.....#......#", "#..A..D......#", "#.....#......#", "########E#####"],
      thieves: [{ name: "the deputy curator", kind: "Insider", speed: 1.7, run: 2.5, scout: 1, fear: 2, pick: 0, nerve: 1.5, disarm: 0, fake: 1, inside: true }], // the thief
      intel: "Has keys to every lock and a staff badge, so cameras ignore them until they are holding the art. Knows a decoy when they see one.", lesson: "Trusted people pass every lock. Watch what they do with access, not only who they are.", hint: "Locks are useless tonight. Watch the way out." }, // teaching
    { id: "zero", name: "Lights out", budget: 450, guards: 1, police: 13, map: [ // night five
      "##W########W##", "#....#...#...#", "#....D...D...#", "#....#...#...#", "##D####D####D#", "#............#", "#............#", "##D####D####D#", "#....#...#...#", "#....D.A.D...#", "#....#...#...#", "##E########W##"],
      thieves: [{ name: "Zero Sleep", kind: "Hacker", speed: 1.9, run: 2.6, scout: 1, fear: 2.5, pick: 1, nerve: 2, disarm: 5, fake: 0, hack: 2 }], // the thief
      intel: "Switches off your two most useful cameras before arriving.", lesson: "Never rely on one kind of control. When one layer goes dark, another has to be awake.", hint: "Assume your two best cameras do not exist. What is left?" }, // teaching
    { id: "twins", name: "Double trouble", budget: 640, guards: 2, police: 12, map: [ // night six
      "###W######W###", "#.....#......#", "#..A..D......#", "#.....#......#", "###D#####D####", "#.....#......#", "W.....D......W", "#.....#......#", "###D#####D####", "#.....#......#", "#.....D...A..#", "######E#######"],
      thieves: [{ name: "Left Twin", kind: "Organized crew", speed: 1.9, run: 2.6, scout: 0.6, fear: 2, pick: 0.8, nerve: 2, disarm: 4, fake: 0, aim: 0 }, { name: "Right Twin", kind: "Organized crew", speed: 1.9, run: 2.6, scout: 0.6, fear: 2, pick: 0.8, nerve: 2, disarm: 4, fake: 0, aim: 1, delay: 3 }], // two thieves
      intel: "Two thieves, two paintings, two directions, three seconds apart.", lesson: "Attackers coordinate, so your response has to cover more than one emergency at a time.", hint: "One alarm calls the police for both of them. Let the first twin give away the second." }, // teaching
  ]; // end of nights

  const api = { TOOLS, NIGHTS }; // the public data
  if (typeof module !== "undefined" && module.exports) module.exports = api; // share with Node
  else root.HeistContent = api; // share with the browser
})(typeof self !== "undefined" ? self : this); // work in both places
