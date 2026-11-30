// Tech Club "Club Helper": a small help bot for the Tech Club robot and micro:bit pages.
//
// It is NOT an AI and it is NOT a person. It is a list of questions and answers (ENTRIES below)
// and a simple word matcher. It makes no network calls. Nothing a student types leaves the page
// and nothing is stored (no cookies, no localStorage, no sessionStorage).
//
// It shows only for members and the owner:
//   techclub.html        watches #member-view (the page shows it only after the club check passed)
//   techclub-build.html  watches #tc-content   (TechClub.requireMember shows it for members)
//   techclub-code.html   watches #tc-content
// The join card never makes the helper show up, because #member-view stays hidden there.
//
// ─────────────────────────────────────────────────────────────────────────────────────────────
// HOW TO ADD OR CHANGE AN ANSWER (the club owner can do this)
// ─────────────────────────────────────────────────────────────────────────────────────────────
// 1. Find the ENTRIES list below. Copy any entry and paste it at the end of its topic.
// 2. Fill in the fields:
//      id    A short unique name, like 'part-ball'. Never use the same id twice.
//      t     The topic. One of: 'mbit', 'kit', 'build', 'makecode', 'ext', 'code', 'drive', 'fix', 'help'.
//      q     The question as a student would say it. It is the text on the button (the "chip").
//      a     The answer. 1 to 4 SHORT sentences, plain words. Never invent numbers, colours,
//            battery types or booklet page numbers. If you are not sure write:
//            'Check your booklet and read the step again.'
//      link  Where to send the student. A name from ANCHORS (see below), or a list of two names,
//            or leave it out. Example: 'lesson4' or ['step-connect', 'lesson3'].
//      k     Words and phrases a student might use. The matcher lowercases, ignores small words
//            (the, a, is, how...), ignores plurals and -ing / -ed, and fixes some spelling.
//            A phrase like 'motor not spin' matches when all its words are in the question,
//            near each other, in any order. Longer phrases are worth more.
//            Add ^number to give a word or phrase more weight: 'wheel^4'.
//            Single common words (like 'motor') are worth little on their own, on purpose.
//      rel   (optional) ids of 1 or 2 entries to show as "Related" buttons.
// 3. Synonyms and common misspellings live in SYN. 'tyre: wheel' means the word tyre counts as wheel.
// 4. Run the test: node $S/club-helper/matcher-test.mjs  (every entry should still be found by its
//    own question, and the off-topic and gibberish questions should still get the fallback).
// 5. To point to a new step or lesson, give the heading an id in the page, then add it to ANCHORS.
// ─────────────────────────────────────────────────────────────────────────────────────────────
(function () {
  'use strict';

  var ASK = 'Check your booklet and read the step again.';
  var FALLBACK_TEXT = 'I am not sure about that one. I only know the Tech Club pages. Try one of these topics, or ask a club member.';
  var THRESHOLD = 3.0;           // the lowest score that counts as an answer
  var MAX_LEN = 300;             // the matcher only reads this many characters

  // Where each link goes. [page, anchor id, label]. The ids are in the pages.
  var BUILD = 'techclub-build.html', CODE = 'techclub-code.html', MB = 'techclub-microbit.html';
  var ANCHORS = {
    'build-booklet': [BUILD, 'build-booklet', 'Build: start here, and the booklet'],
    'build-parts':   [BUILD, 'build-parts', 'Build: Check your parts'],
    'build-extra':   [BUILD, 'build-extra', 'Build: parts you may need'],
    'build-order':   [BUILD, 'build-order', 'Build: start the build'],
    'step-fold':     [BUILD, 'step-fold', 'Build step 1: Fold the chassis'],
    'step-motors':   [BUILD, 'step-motors', 'Build step 2: Put on the motors'],
    'step-wheels':   [BUILD, 'step-wheels', 'Build step 3: Put on the wheels'],
    'step-ball':     [BUILD, 'step-ball', 'Build step 4: Add the ball'],
    'step-band':     [BUILD, 'step-band', 'Build step 5: Use the rubber band'],
    'step-connect':  [BUILD, 'step-connect', 'Build step 6: Connect the motors'],
    'step-microbit': [BUILD, 'step-microbit', 'Build step 7: Plug in the micro:bit'],
    'step-power':    [BUILD, 'step-power', 'Build step 8: Add power'],
    'build-check':   [BUILD, 'build-check', 'Build: Check your robot'],
    'build-test':    [BUILD, 'build-test', 'Build: Test it'],
    'build-trouble': [BUILD, 'trouble', 'Build: When something goes wrong'],
    'code-note':     [CODE, 'code-note', 'Code: about MakeCode'],
    'code-lessons':  [CODE, 'code-lessons', 'Code: all the lessons'],
    'code-trouble':  [CODE, 'trouble', 'Code: When something goes wrong'],
    'lesson0':       [CODE, 'lesson0', 'Lesson 0: Open MakeCode'],
    'lesson1':       [CODE, 'lesson1', 'Lesson 1: Hello micro:bit'],
    'lesson2':       [CODE, 'lesson2', 'Lesson 2: Add the Klip Motor extension'],
    'lesson3':       [CODE, 'lesson3', 'Lesson 3: Spin one motor with button A'],
    'lesson4':       [CODE, 'lesson4', 'Lesson 4: Drive forward'],
    'lesson5':       [CODE, 'lesson5', 'Lesson 5: Turn'],
    'lesson6':       [CODE, 'lesson6', 'Lesson 6: Drive a square'],
    'lesson7':       [CODE, 'lesson7', 'Lesson 7: Make your own course'],
    'mb-map':        [MB, 'mb-missions', 'micro:bit: all the missions'],
    'mb-welcome':    [MB, 'mb-welcome', 'micro:bit: Driver and Coach'],
    'mb-parts':      [MB, 'm0-s1', 'Mission 0: the parts of the board'],
    'mb-v2':         [MB, 'm0-s2', 'Mission 0: Your micro:bits are version 2'],
    'mb-features':   [MB, 'm0-s3', 'Mission 0: What can my micro:bit do?'],
    'mb-power':      [MB, 'm9', 'Mission 1: Power up and play'],
    'mb-power-on':   [MB, 'm9-s1', 'Mission 1: Switch it on'],
    'mb-power-heart':[MB, 'm9-s2', 'Mission 1: Say hello (the heart)'],
    'mb-explore':    [MB, 'm9-s3', 'Mission 1: Explore'],
    'mb-power-off':  [MB, 'm9-s4', 'Mission 1: Switch it off'],
    'mb-stages':     [MB, 'mb-welcome', 'micro:bit: the 4 steps'],
    'mb-open':       [MB, 'm1-s1', 'Mission 2: Open MakeCode'],
    'mb-pair':       [MB, 'm1-s3', 'Mission 2: Send it to your micro:bit'],
    'mb-nodl':       [MB, 'm1-s4', 'Mission 2: It did not download?'],
    'mb-name':       [MB, 'm2', 'Mission 3: Name tag'],
    'mb-buttons':    [MB, 'm3', 'Mission 4: Buttons'],
    'mb-logo':       [MB, 'm10', 'Mission 5: Touch-logo pet'],
    'mb-logo-event': [MB, 'm10-s2', 'Mission 5: Tickle the logo'],
    'mb-music':      [MB, 'm11', 'Mission 6: Music maker'],
    'mb-volume':     [MB, 'm11-s1', 'Mission 6: Set the volume first'],
    'mb-tempo':      [MB, 'm11-s4', 'Mission 6: Change the speed'],
    'mb-clap':       [MB, 'm12', 'Mission 7: Clap counter and noise meter'],
    'mb-sound-sim':  [MB, 'm12-s4', 'Mission 7: Test on the screen'],
    'mb-threshold':  [MB, 'm12-s5', 'Mission 7: How loud is loud?'],
    'mb-noise':      [MB, 'm12-try', 'Mission 7: Make a noise meter'],
    'mb-dice':       [MB, 'm4', 'Mission 8: Dice'],
    'mb-sensors':    [MB, 'm5', 'Mission 9: Sensors'],
    'mb-radio':      [MB, 'm6', 'Mission 10: Radio'],
    'mb-radio-set':  [MB, 'm6-s1', 'Mission 10: the group number'],
    'mb-react':      [MB, 'm7', 'Mission 11: Reaction game'],
    'mb-capstone':   [MB, 'm8', 'Mission 12: Your own program'],
    'mb-trouble':    [MB, 'trouble', 'micro:bit: When something goes wrong']
  };

  var TOPICS = [
    { id: 'mbit',     name: 'Meet the micro:bit' },
    { id: 'kit',      name: 'The kit and its parts' },
    { id: 'build',    name: 'Building the robot' },
    { id: 'makecode', name: 'MakeCode basics' },
    { id: 'ext',      name: 'The Klip Motor extension' },
    { id: 'code',     name: 'Motors, speed and buttons' },
    { id: 'drive',    name: 'Driving, turning, squares' },
    { id: 'fix',      name: 'Fixing problems' },
    { id: 'help',     name: 'Getting help' }
  ];

  // Words that mean the same thing. variant: what it counts as. Spelling mistakes go here too.
  var SYN = {
    wheel: 'tire tires tyre tyres whel whell wheal weel whels wheeel wheelz wheell',
    motor: 'engine engines moter motr motar mottor mtr motoor',
    robot: 'car buggy bot bots robo robbot robit robbo vehicle rover machine buggie robots',
    spin: 'rotate rotates rotating rotation twirl whirl spinn',
    not: 'dont doesnt wont cant cannot isnt arent didnt wasnt couldnt wouldnt shouldnt no never without havent hasnt dosnt dnt wount doesn dont\'t nt',
    microbit: 'micorbit microbits mikrobit mircobit mircrobit microbot microbbit',
    speaker: 'speker spekar speeker spaker speakr speakers',
    microphone: 'micophone mircophone microfone microphon mikrophone',
    volume: 'volumn volum vollume',
    threshold: 'treshold thresold threshhold thresshold',
    clap: 'clapp clapping clapped claping',
    makecode: 'makecod makcode makecoed makecde',
    download: 'downlaod dowload donwload downoad downlod',
    extension: 'extention extenstion addon plugin plugins extentions',
    clip: 'alligator crocodile aligator alegator aligater clamp',
    wire: 'cable cord lead jumper wires',
    forward: 'foward forwards forwad forwerd ahead',
    backward: 'backwards bakward backwrds',
    stop: 'halt stoped',
    fast: 'quick quickly rapid speedy faster fastest',
    slow: 'slowly sluggish crawling slower slowest',
    code: 'program programming script coding programs',
    broken: 'broke busted dead faulty',
    teacher: 'capellini teacher mr mister sir',
    colour: 'color colors colours',
    chassis: 'chasis chasssis chassi chasses chassy',
    button: 'buton botton buttom buttn',
    simulator: 'simulater simulation simulate sim',
    javascript: 'java js javascrip javascipt',
    pause: 'wait delay sleep',
    speed: 'velocity rpm',
    fold: 'bend folded folds',
    connect: 'hook plug join link',
    attach: 'fix mount install fit stick put place push',
    drive: 'go goes going went',
    tidy: 'clean cleanup',
    battery: 'batteries batery baterry batterys',
    circle: 'circles circular',
    rubberband: 'elastic',
    help: 'halp hlp',
    shake: 'shaek shaik shakin shaking shakes shaked shaken',
    chromebook: 'chromebok chrome-book crhomebook chromebooks chromebok',
    radio: 'radeo raido radios',
    coach: 'coch coache coatch coche',
    pair: 'paring pairng pairing paired pairs',
    temperature: 'temp temprature tempature temperture temperatur',
    variable: 'varible variabel varable variables',
    dice: 'die dies',
    reset: 'reseet resett',
    maintenance: 'maintenence maintanance maintainance maintenace'
  };

  // The stopwords: small words that carry no meaning for matching.
  var STOP = ('a an the is are was were am be been it its i me my we our you your to of in at for with and or but so this that ' +
    'these those there here do does did can could will would should how what when where why which who please pls just really very ' +
    'also then than as if by from about into im ive ill id some any have has had like thing stuff because ok okay yes ' +
    'hey hi yo').split(' ');

  // ───────────────────────────────────────────────────────────────────────────────────────────
  // THE KNOWLEDGE BASE
  // ───────────────────────────────────────────────────────────────────────────────────────────
  var ENTRIES = [
    // ── kit: the kit and its parts ─────────────────────────────────────────────
    { id: 'parts-list', t: 'kit', q: 'What is in the kit box?',
      a: 'This is the Kitronik Simple Robotics Kit for the BBC micro:bit. The box has the Klip Motor Driver, 2 small geared motors, 2 wheels with tyres, clip leads, a cardboard chassis, a ping pong ball and a rubber band. Tick them off on the build page.',
      link: 'build-parts', rel: ['parts-missing', 'build-order'],
      k: ['kit^4', 'box^1.5', 'parts^1.5', 'part^1.5', 'kitronik^5', 'simple robotics^5', 'whats in the box^5', 'in the box^4', 'included^3.2',
          'contents^3.2', 'check parts^5', 'check my parts^5', 'what do i get^4', 'pieces^3.2', 'components^3.2', 'inventory^3.2', 'tick parts^4',
          'checklist^5', 'robotics kit^5', 'what comes with^4', 'all the parts^4'] },
    { id: 'parts-missing', t: 'kit', q: 'What is NOT in the box?',
      a: 'The micro:bit, scissors and a small screwdriver may not be in the box. Look in the box again, and check the parts page in your booklet. Use a substitute only if the booklet says you can. Check your booklet to see how to power the robot.',
      link: 'build-extra', rel: ['parts-list', 'part-microbit'],
      k: ['not box^5', 'missing^3', 'need to bring^5', 'bring^3', 'else need^5', 'what else^3', 'extra parts^4', 'extra^1.5', 'forgot^2',
          'not included^5', 'not in the kit^5', 'do i need to bring^5', 'bring my own^4', 'what to bring^5', 'need own^3', 'part missing^4', 'missing part^5',
          'cant find microbit^4', 'no microbit^4', 'no scissors^4', 'no screwdriver^4', 'which tools^4', 'tools^1.5', 'tool^1.5', 'bring scissors^9', 'need scissors^9', 'have scissors^9', 'bring screwdriver^9', 'need screwdriver^9'] },
    { id: 'part-driver', t: 'kit', q: 'What is the Klip Motor Driver?',
      a: 'The Klip Motor Driver is the motor board. The micro:bit plugs into it. The motors connect to it at Motor 1 and Motor 2.',
      link: 'build-parts', rel: ['step-connect', 'part-microbit'],
      k: ['motor driver^6', 'klip motor driver^7', 'driver^5', 'motor board^6', 'board^5', 'klip^5', 'what is the klip^5', 'circuit board^4', 'green board^3', 'controller^1.5'] },
    { id: 'part-motors', t: 'kit', q: 'What are the two motors for?',
      a: 'The kit has 2 small geared motors. One motor turns each wheel. When the motors spin, the wheels spin and the robot moves.',
      link: ['build-parts', 'step-motors'], rel: ['part-wheels', 'step-motors'],
      k: ['geared motor^6', 'gear^3', 'gears^3', 'gearbox^4', 'how many motors^6', 'two motors^5', '2 motors^5', 'what do the motors do^6', 'motor for^3', 'what are the motors^5', 'motors^2', 'motor^1'] },
    { id: 'part-wheels', t: 'kit', q: 'How do the wheels go on?',
      a: 'The kit has 2 wheels with tyres. Push a wheel with its tyre onto each motor. Then check the wheel turns easily.',
      link: 'step-wheels', rel: ['t-wheel-rub', 'step-motors'],
      k: ['wheel^3', 'tyre^3', 'how many wheels^6', 'put on wheel^6', 'attach wheel^6', 'wheel on^5', 'wheel go on^6', 'push wheel^5', 'add wheel^5', 'fit wheel^5', 'wheel motor^4', 'wheels^3', 'step 3^3'] },
    { id: 'part-clip', t: 'kit', q: 'What are clip leads?',
      a: 'Clip leads are wires with a clip on each end. They are also called alligator clips. You use them to join the motors to the Klip Motor Driver.',
      link: 'step-connect', rel: ['step-connect', 'build-check'],
      k: ['clip^4', 'clip lead^6', 'alligator clip^6', 'wire^3', 'coloured wire^4', 'what are the wires^5', 'what are the clips^5', 'what are leads^5', 'crocodile clip^5', 'clips^4', 'clip lead^8', 'clip wire^8'] },
    { id: 'part-chassis', t: 'kit', q: 'What is the chassis?',
      a: 'The chassis is the body of the robot. It is one flat piece of cardboard. You cut it and fold it into shape.',
      link: 'step-fold', rel: ['build-order', 'parts-missing'],
      k: ['scissors^4', 'use scissors^8', 'cutting^3', 'chassis^5', 'cardboard^4', 'body^1.5', 'frame^1.5', 'base^1.5', 'fold chassis^6', 'folding^3', 'fold^3', 'cut chassis^5', 'one piece^4', 'flat piece^4', 'step 1^3', 'cut cardboard^5', 'cut^1.5', 'fold cardboard^5', 'cut cardboard^8'] },
    { id: 'part-ball', t: 'kit', q: 'What is the ping pong ball for?',
      a: 'The ping pong ball is the caster. It helps the robot roll along the floor. Add it as the booklet shows.',
      link: 'step-ball', rel: ['build-order', 'part-band'],
      k: ['ping pong^6', 'pingpong^6', 'ball^5', 'caster^5', 'castor^5', 'third wheel^5', 'roll^3', 'table tennis^4', 'step 4^3', 'add ball^5', 'ball for^5'] },
    { id: 'part-band', t: 'kit', q: 'What is the rubber band for?',
      a: 'The kit has a rubber band. Use it where the booklet shows. Look at the booklet picture for this step.',
      link: 'step-band', rel: ['part-ball', 'build-order'],
      k: ['rubberband^6', 'rubber^5', 'band^4', 'elastic^4', 'rubber band for^7', 'step 5^3', 'use rubber band^6'] },
    { id: 'part-microbit', t: 'kit', q: 'What is the micro:bit?',
      a: 'The micro:bit is a small computer. You write the program for it in MakeCode. It plugs into the Klip Motor Driver. It may not be in the box. Look in the box again and check the parts page in your booklet.',
      link: 'step-microbit', rel: ['step-microbit', 'mc-what'],
      k: ['microbit^4', 'what is microbit^6', 'little computer^4', 'small computer^4', 'bbc^4', 'bbc microbit^6', 'where microbit^5', 'microbit board^4', 'brain^1.5'] },
    { id: 'part-booklet', t: 'kit', q: 'What is the booklet? Which page?',
      a: 'The printed booklet (version V1.4) has the exact steps and the pictures. If this page and the booklet are different, the booklet is right. I do not know the page numbers. Look for the parts page and the build steps in your booklet.',
      link: 'build-booklet', rel: ['build-order', 'help-stuck'],
      k: ['booklet^6', 'guide^1.5', 'manual^5', 'instructions^4', 'instruction^4', 'v1 4^6', 'printed^4', 'kitronik guide^5', 'page number^6', 'which page^6', 'what page^6',
          'paper^1.5', 'pdf^1.5', 'picture^1.5', 'pictures^1.5', 'diagram^1.5', 'exact steps^5', 'booklet wrong^5', 'booklet different^5', 'page^4'] },
    { id: 'part-battery', t: 'kit', q: 'What batteries does it use?',
      a: 'I am not sure which batteries your kit uses. Check your booklet.',
      link: 'step-power', rel: ['power-on', 'parts-missing'],
      k: ['battery^5', 'battery pack^6', 'aa^4', 'aaa^4', 'power source^5', 'what power^4', 'type of battery^6', 'which battery^6', 'batteries^5', 'charge^1.5', 'charging^1.5', 'cell^1.5', 'coin cell^4', 'rechargeable^4'] },
    { id: 'kit-what', t: 'kit', q: 'What are we making in Tech Club?',
      a: 'We build a small robot from the Kitronik Simple Robotics Kit. Then we write programs in MakeCode so it can drive and turn. You can even try to drive a square.',
      link: 'build-order', rel: ['parts-list', 'code-lessons'],
      k: ['project^1.5', 'tech club^3', 'make robot^5', 'build robot^5', 'goal^3', 'what are we building^6', 'what are we making^6', 'about club^4', 'what is this^3', 'what do we do^5', 'what is tech club^5', 'robotics^3'] },

    // ── build: building the robot ──────────────────────────────────────────────
    { id: 'build-order', t: 'build', q: 'What order do I build it in?',
      a: 'Go in this order. Fold the chassis, put on the motors, wheels, ball and rubber band, connect the motors, plug in the micro:bit, then add power. If your booklet puts the steps in a different order, follow the booklet.',
      link: 'build-order', rel: ['build-tips', 'build-check'],
      k: ['build^3.2', 'build order^6', 'order^1.5', 'steps^1.5', 'step^1.5', 'where start^5', 'start^1.5', 'first^1.5', 'what first^5', 'how build^5', 'put together^6', 'assemble^5', 'assembly^5',
          'how to build^5', 'building^3.2', 'what next^2', 'build robot^3', 'make robot^3', 'construct^5', 'which step^5', 'step by step^5', 'begin^1.5', 'first thing^1.5'] },
    { id: 'step-motors', t: 'build', q: 'How do I put on the motors?',
      a: 'Fix the two small motors to the chassis. Follow the booklet page for this step. You may need a small screwdriver, so check your booklet.',
      link: 'step-motors', rel: ['step-connect', 'part-wheels'],
      k: ['put on motor^7', 'attach motor^7', 'mount motor^7', 'motor on chassis^7', 'motors chassis^6', 'step 2^3', 'screwdriver^5', 'screw^4', 'screws^4', 'fix motor^6', 'install motor^6', 'where motors go^6', 'motor goes^5', 'screwdriver motor^9', 'screwdriver for motors^9'] },
    { id: 'step-connect', t: 'build', q: 'How do I connect the motors with the clip leads?',
      a: 'Use the clip leads to join each motor to Motor 1 or Motor 2 on the Klip Motor Driver. Do not guess. Follow the booklet and look at its picture for this step.',
      link: 'step-connect', rel: ['wiring-colour', 'part-clip'],
      k: ['connect motor^7', 'connect^3.2', 'motor 1^5', 'motor 2^5', 'which clip^6', 'which lead^6', 'which wire^6', 'wiring^3', 'wire up^6', 'where clips go^6', 'clip motor^6', 'where wires go^6', 'wire motor^6',
          'join motor^6', 'step 6^3', 'clip lead motor^7', 'motor1^3', 'motor2^3', 'clips on motor^6', 'wire the motors^6', 'where do the clips^6', 'attach wire^6', 'attach clip^6'] },
    { id: 'wiring-colour', t: 'build', q: 'Which colour clip goes where?',
      a: 'I do not know which colour goes where. Do not guess. Look at the booklet picture for the clip leads.',
      link: 'step-connect', rel: ['step-connect', 'help-stuck'],
      k: ['colour^1.5', 'red^1', 'black^1', 'blue^1', 'which colour^8', 'colour clip^6', 'colour wire^6', 'what colour^6', 'red wire^5', 'black wire^5', 'polarity^5', 'plus^1.5', 'minus^1.5', 'positive^1.5', 'negative^1.5', 'right way^3', 'colour wire^8', 'colour clip^8', 'what colour wire^8'] },
    { id: 'step-microbit', t: 'build', q: 'How do I plug in the micro:bit?',
      a: 'Slide the micro:bit into the Klip Motor Driver, the right way round. Look at the booklet picture to check. Do not push hard.',
      link: 'step-microbit', rel: ['part-microbit', 'power-on'],
      k: ['plug microbit^7', 'connect microbit^7', 'put microbit^6', 'insert microbit^7', 'slide microbit^7', 'microbit slot^6', 'microbit in^4', 'right way round^6', 'upside down^6', 'which way microbit^7',
          'edge connector^5', 'microbit fit^6', 'step 7^3', 'microbit into driver^7', 'microbit way^5', 'attach microbit^7', 'microbit backwards^6', 'microbit wrong way^6', 'way round^8', 'microbit round^8', 'which way round^9', 'after connect motor^9', 'after step 6^8'] },
    { id: 'power-on', t: 'build', q: 'How do I power it on?',
      a: 'Add power the way the booklet says. Then do the "Check your robot" screen on the build page.',
      link: 'step-power', rel: ['build-check', 'part-battery'],
      k: ['power^3.2', 'power on^6', 'switch on^6', 'turn on robot^6', 'turn it on^5', 'on switch^5', 'switch^3', 'add power^6', 'power up^5', 'power robot^6', 'start robot^3', 'switch it on^6', 'how turn on^5',
          'step 8^3', 'power robot on^6', 'how do i power^7', 'power off^5', 'switch off^5', 'turn off robot^6', 'on off^3', 'powered^3', 'power it^5', 'plug in power^6', 'turn on^7', 'robot on^7', 'turn robot on^9', 'can i switch on^8', 'can i power on^8', 'when switch on^8'] },
    { id: 'build-check', t: 'build', q: 'How do I check my robot is ready?',
      a: 'Check that the wheels turn easily and nothing is loose. Check the clips are on tight and the metal ends are not touching. Check the micro:bit is the right way round. Tick every box on the "Check your robot" screen.',
      link: 'build-check', rel: ['after-build', 'build-tips'],
      k: ['check works^6', 'check robot^6', 'ready^3.2', 'is it ready^6', 'built^3.2', 'test robot^5', 'before code^5', 'checklist^5', 'robot ready^6', 'check it works^7', 'am i done^5', 'is it built right^7', 'built right^6', 'checks^3.2',
          'clip ends^8', 'touch clips^8', 'metal ends^8', 'touching clips^8', 'clips touching^9', 'clips together^9', 'short circuit^8', 'clips touch^9', 'ends touch^9', 'metal clips^8', 'ends together^8', 'crossed wires^8', 'touch together^8', 'touch each other^8', 'metal touching^9', 'wires touching^9', 'wires touch^9'] },
    { id: 'build-tips', t: 'build', q: 'Any tips for building?',
      a: 'Do one step at a time. Read the booklet step first. Do not force parts. Tick the "Done? Check it" box, and compare your robot to the booklet picture.',
      link: 'build-order', rel: ['build-order', 'help-stuck'],
      k: ['tips^5', 'tip^5', 'advice^5', 'hints^5', 'hint^5', 'any tips^6', 'help building^6', 'easy^1.5', 'easier^1.5', 'best way^4', 'trick^1.5', 'build tips^7', 'how to do better^5'] },
    { id: 'after-build', t: 'build', q: 'What do I do after I build it?',
      a: 'Finish the "Check your robot" screen and the test. Then go to the Code the robot page and do the lessons in order, starting with Lesson 0. Lesson 3 spins one wheel.',
      link: ['code-lessons', 'lesson3'], rel: ['mc-what', 'code-lessons'],
      k: ['after building^6', 'after build^6', 'finished^3.2', 'next step^4', 'what now^5', 'i finished^5', 'whats next^4', 'what do i do next^6', 'done^1.5', 'built it^5', 'what after^5', 'once built^5', 'after its built^6', 'done building^8', 'finished building^8', 'done build^8'] },

    // ── makecode: MakeCode basics ──────────────────────────────────────────────
    { id: 'mc-what', t: 'makecode', q: 'What is MakeCode?',
      a: 'MakeCode is a free coding website. It runs in your browser. You use blocks, and you can also see the same program as JavaScript.',
      link: 'lesson0', rel: ['mc-open', 'mc-blocks-js'],
      k: ['makecode^5', 'coding website^6', 'what do i code in^6', 'program in^4', 'software^1.5', 'app^1.5', 'editor^1.5', 'code editor^5', 'what is makecode^7', 'coding^1.5', 'blocks^1.5', 'what do we use to code^6'] },
    { id: 'mc-open', t: 'makecode', q: 'How do I open MakeCode?',
      a: 'Open makecode.microbit.org in your browser. It is free, and it runs in the browser. There is also a link at the top of the Code the robot page.',
      link: 'lesson0', rel: ['mc-new', 'mc-what'],
      k: ['open makecode^7', 'makecode website^7', 'website^5', 'url^5', 'address^1.5', 'makecode microbit org^7', 'where makecode^6', 'go to makecode^7', 'link makecode^6', 'where code^4', 'where do i code^6',
          'which website^6', 'what website^6', 'start makecode^6', 'get makecode^6', 'internet^1.5', 'open the editor^5', 'write code^7', 'type code^7', 'where type^6'] },
    { id: 'mc-new', t: 'makecode', q: 'How do I start a new project?',
      a: 'In MakeCode, click New Project. Type a name, like robot. Then click Create. You will see the micro:bit picture on the left and your blocks in the middle.',
      link: 'lesson0', rel: ['mc-open', 'ext-add'],
      k: ['new project^7', 'project^1.5', 'start project^6', 'create project^6', 'name project^5', 'name^1.5', 'start code^4', 'blank project^5', 'begin project^5', 'new program^5', 'make project^6', 'create^1.5', 'start new^5', 'new makecode^8'] },
    { id: 'mc-sim', t: 'makecode', q: 'What is the simulator?',
      a: 'The micro:bit picture on the left side of MakeCode is the simulator. It shows a pretend micro:bit running your program. Download your program to use it on the real micro:bit.',
      link: 'lesson0', rel: ['mc-download', 'mc-new'],
      k: ['simulator^7', 'pretend microbit^6', 'picture on left^6', 'virtual^1.5', 'preview^5', 'test without microbit^7', 'microbit picture^6', 'the picture^3', 'screen on left^5', 'run without robot^6', 'left microbit^7', 'looks like microbit^7', 'look microbit^7', 'test code not robot^8', 'not robot^6', 'run not robot^8', 'try code not robot^8'] },
    { id: 'mc-download', t: 'makecode', q: 'How do I get my program onto the micro:bit?',
      a: 'Plug the micro:bit into the computer with the USB cable. Click Download. Move the file onto the drive called MICROBIT. If your computer does it a different way, or you see pairing, read the box MakeCode shows and follow its steps.',
      link: 'lesson0', rel: ['t-nodownload', 'mc-sim'],
      k: ['download^6', 'send program^6', 'put code on microbit^7', 'put program^6', 'transfer^5', 'usb^5', 'flash^5', 'copy microbit^6', 'upload^5', 'pair^5', 'pairing^6',
          'connect microbit computer^7', 'load code^6', 'microbit drive^6', 'hex^1.5', 'run on microbit^6', 'get code onto^7', 'send code^6', 'get program^5', 'save to microbit^6', 'download code^7', 'bluetooth^1.5',
          'use on microbit^6', 'cable^3', 'put code robot^8', 'code on robot^8', 'code onto robot^8', 'program robot^8', 'put program on^8', 'attach code^8'] },
    { id: 'mc-blocks-js', t: 'makecode', q: 'What is the difference between blocks and JavaScript?',
      a: 'Blocks and JavaScript are two ways to show the same program. Click JavaScript at the top of MakeCode to see the code. Click Blocks to go back. These lessons use blocks and JavaScript.',
      link: 'lesson0', rel: ['mc-what', 'code-motoron'],
      k: ['javascript^6', 'blocks^3.2', 'block^1.5', 'text code^5', 'python^5', 'switch to javascript^7', 'difference blocks^6', 'type code^1.5', 'show code^4', 'blocks javascript^7', 'typing^1.5',
          'what is javascript^7', 'js^5', 'which is better^5', 'drag^1.5', 'code view^5', 'see code^7', 'code instead blocks^8', 'instead of blocks^8', 'explain blocks^6', 'what are blocks^7'] },
    { id: 'mc-startforever', t: 'makecode', q: 'What are "on start" and "forever"?',
      a: '"On start" runs one time, when the program begins. "Forever" runs again and again. You put your blocks inside them.',
      link: 'lesson1', rel: ['mc-hello', 'mc-buttons'],
      k: ['on start^7', 'forever^7', 'run once^6', 'loop forever^6', 'start block^5', 'what is on start^7', 'again and again^5', 'one time^5', 'repeat forever^6', 'forever block^7', 'starts^2'] },
    { id: 'mc-hello', t: 'makecode', q: 'How do I show Hello on the micro:bit?',
      a: 'Open Basic. Drag "show icon" into "on start" and "show string" into "forever". Type Hello in the box. Download it and watch the lights.',
      link: 'lesson1', rel: ['mc-startforever', 'mc-download'],
      k: ['hello^1.5', 'show icon^7', 'show string^7', 'heart^5', 'lights^3.2', 'leds^3.2', 'led^3.2', 'display^3.2', 'show text^6', 'scroll^3.2', 'print^3.2', 'say hello^7', 'show name^6', 'write word^6', 'show word^6', 'lesson 1^5', 'basic^1.5', 'show picture^6', 'say hello^7', 'show hello^7'] },
    { id: 'mc-different', t: 'makecode', q: 'My blocks look different from the lesson',
      a: 'If a block looks different in your MakeCode, trust the block picture in MakeCode. MakeCode changes now and then. The JavaScript on the lesson page should still help you.',
      link: 'code-note', rel: ['mc-blocks-js', 'ext-missing'],
      k: ['look different^7', 'different block^7', 'not same^5', 'doesnt match^6', 'blocks dont match^7', 'new version^5', 'changed^1.5', 'looks different^7', 'different from lesson^7', 'picture different^6', 'blocks different^7', 'dont look same^6'] },
    { id: 'mc-buttons', t: 'makecode', q: 'How do buttons A and B work?',
      a: 'Use the "on button A pressed" block from Input. Put blocks inside it. They run when you press A. Button B works the same way.',
      link: 'lesson3', rel: ['code-motoron', 't-button-nothing'],
      k: ['button^5', 'buttons^5', 'button a^6', 'button b^6', 'press^1.5', 'pressed^1.5', 'on button^6', 'input^1.5', 'press a^6', 'press b^6', 'a and b^5', 'ab button^6', 'use buttons^7', 'button block^7', 'button code^6', 'click button^5'] },

    // ── ext: the Klip Motor extension ──────────────────────────────────────────
    { id: 'ext-what', t: 'ext', q: 'What is an extension?',
      a: 'An extension adds new blocks to MakeCode. The Klip Motor extension adds the blocks that run the motors.',
      link: 'lesson2', rel: ['ext-add', 'ext-js-name'],
      k: ['extension^5', 'what is extension^7', 'add blocks^5', 'new blocks^5', 'plugin^5', 'package^5', 'library^5', 'extra blocks^5', 'extensions^5', 'why extension^6', 'what does extension do^7'] },
    { id: 'ext-add', t: 'ext', q: 'How do I add the Klip Motor extension?',
      a: 'In MakeCode, click Advanced, then Extensions. Search for: Kitronik Klip Motor. Click the Klip Motor box. You can also type the address github.com/KitronikLtd/pxt-kitronik-klip-motor.',
      link: 'lesson2', rel: ['ext-missing', 'ext-js-name'],
      k: ['add extension^7', 'klip motor extension^8', 'advanced^5', 'kitronik klip motor^8', 'install extension^7', 'get motor blocks^7', 'github^5', 'search extension^7', 'pxt^5', 'extensions advanced^7', 'add klip^6',
          'klip motor^5', 'find extension^7', 'import^1.5', 'add the motor blocks^7', 'kitronik^5', 'lesson 2^5', 'where extension^7', 'load extension^7', 'add package^6', 'search klip^6', 'how get motor blocks^7', 'advanced makecode^7', 'find kitronik^8', 'type kitronik^8', 'kitronik thing^8', 'find motor block^8', 'find klip^7', 'where klip^6'] },
    { id: 'ext-missing', t: 'ext', q: 'I cannot find the motor blocks',
      a: 'Click Advanced, then Extensions, and search for Kitronik Klip Motor again. Did you start a new project? Then add the extension again in that project. Still stuck? Reload the page, check you are online, and try again.',
      link: 'lesson2', rel: ['ext-add', 'mc-different'],
      k: ['extension missing^8', 'not find^4', 'no motor blocks^8', 'motor blocks missing^8', 'where are the motor blocks^8', 'blocks gone^7', 'disappeared^5', 'not showing^6', 'cant find motor^8', 'motor block^5', 'missing blocks^7',
          'motor blocks not^7', 'where is motor on^7', 'no klip^6', 'extension not^6', 'extension gone^8', 'blocks not there^7', 'cant find blocks^7', 'lost blocks^7', 'extension not working^8', 'extension error^8', 'extension fail^8'] },
    { id: 'ext-js-name', t: 'ext', q: 'What is the extension name in JavaScript?',
      a: 'In JavaScript the extension name is kitronik_klip_motor. The blocks look like kitronik_klip_motor.motorOn and kitronik_klip_motor.motorOff.',
      link: 'lesson2', rel: ['code-motoron', 'mc-blocks-js'],
      k: ['extension name^7', 'name in javascript^7', 'kitronik klip motor javascript^8', 'namespace^5', 'javascript name^7', 'what is the extension called^7', 'extension called^7', 'js name^7', 'code name^5', 'kitronikklipmotor^9'] },

    // ── code: motors, speed and buttons ────────────────────────────────────────
    { id: 'code-motoron', t: 'code', q: 'How do I turn a motor on and off?',
      a: 'Use the "motor on" block to start a motor. Choose Motor1 or Motor2, a direction and a speed. Use "motor off" to stop it. Lesson 3 uses button A to turn Motor 1 on and button B to turn it off.',
      link: 'lesson3', rel: ['code-speed', 'mc-buttons'],
      k: ['motor on^7', 'motor off^7', 'motoron^7', 'motoroff^7', 'start motor^7', 'run motor^7', 'turn motor on^9', 'make motor go^9', 'one motor^6', 'spin one^6', 'single motor^6',
          'spin motor^7', 'spin wheel^6', 'lesson 3^6', 'start the motor^7', 'switch motor^6', 'motor block^6', 'how to run a motor^8', 'make motor spin^8', 'use motor^6', 'control motor^7', 'make wheel spin^7', 'test motor^6',
          'motor code^7', 'move motor^6', 'spin one wheel^7', 'drive motor^7'] },
    { id: 'code-speed', t: 'code', q: 'What does speed mean?',
      a: 'Speed is a number from 0 to 100. A bigger number makes the motor go faster. The lessons use 50. Try a few numbers to see what happens.',
      link: 'lesson3', rel: ['t-speed', 'code-direction'],
      k: ['speed^5', 'what is speed^7', '0 to 100^7', 'speed number^7', 'how fast^5', 'percent^5', 'what is 50^6', '100^1.5', 'number^1.5', 'speed value^7', 'what number^5', 'change speed^6', 'set speed^6', 'bigger number^6', 'what speed^7', 'max speed^6', 'maximum^1.5', 'top speed^6', 'full speed^6', 'the 50^5', '50^3.2', '20^3.2', '100^3.2'] },
    { id: 'code-direction', t: 'code', q: 'What do Forward and Reverse mean?',
      a: 'Forward spins a motor one way. Reverse spins it the other way. If a wheel goes the wrong way, swap Forward and Reverse in that block.',
      link: 'lesson3', rel: ['t-backward', 'code-turn'],
      k: ['reverse^5', 'forward^3.2', 'direction^5', 'motor direction^7', 'forward and reverse^8', 'other way^5', 'what is reverse^7', 'what is forward^7', 'forward block^6', 'reverse block^6', 'which direction^7', 'change direction^7', 'swap direction^7', 'motordirection^7', 'what does reverse do^9'] },
    { id: 'code-pause', t: 'code', q: 'What is pause (ms)?',
      a: 'Pause waits. The number is in milliseconds, so 800 is 800 thousandths of a second. The motors keep running while it waits. A longer pause means a longer drive.',
      link: 'lesson4', rel: ['code-further', 'code-change'],
      k: ['pause^5', 'ms^4', 'millisecond^6', 'delay^5', 'sleep^1.5', 'wait^1.5', 'how long^4', 'time^1.5', 'duration^4', 'pause time^7', 'what is 800^7', 'what is ms^7', 'the 800^5', 'pause block^7', 'what does pause do^8', 'what is pause^8'] },
    { id: 'code-stop', t: 'code', q: 'How do I make the robot stop?',
      a: 'Use "motor off" for Motor 1 and for Motor 2. Every "motor on" needs a "motor off". In Lesson 4 the robot stops after the pause.',
      link: 'lesson4', rel: ['code-motoron', 'code-pause'],
      k: ['stop^3.2', 'stop robot^6', 'wont stop^7', 'not stop^7', 'keeps going^7', 'never stops^7', 'run away^6', 'make stop^6', 'how to stop^7', 'stopping^3.2', 'wont stop moving^8', 'keep going^6', 'doesnt stop^7', 'how do i stop it^7', 'not stopping^7', 'stop the robot^7', 'will not stop^7', 'wheels keep^6', 'goes on^4', 'forever going^6', 'stop motor^8', 'not stop^9', 'never stop^9', 'end program^8', 'end code^8', 'stop wheel^8', 'stop turning^8', 'stop spin^8', 'wheel stop^8'] },
    { id: 'code-lessons', t: 'code', q: 'What lessons are there?',
      a: 'There are 8 lessons, numbered 0 to 7. You start with MakeCode and the extension, then spin a motor, drive, turn and drive a square. Lesson 7 is a challenge to make your own course.',
      link: 'code-lessons', rel: ['after-build', 'mc-what'],
      k: ['lessons^6', 'lesson^1.5', 'what lessons^7', 'list of lessons^7', 'what will i learn^7', 'all lessons^7', 'which lesson^6', 'how many lessons^7', 'lesson list^7', 'what lesson^6', 'learn^1.5', 'course^2', 'curriculum^3.2', 'what is lesson^6'] },

    // ── drive: driving, turning and squares ────────────────────────────────────
    { id: 'code-forward', t: 'drive', q: 'How do I make the robot drive forward?',
      a: 'Use "motor on" for Motor 1 and Motor 2, both Forward, speed 50. Add "pause (ms) 800". Then use "motor off" for both motors. Put the robot on the floor and press A.',
      link: 'lesson4', rel: ['code-further', 't-backward'],
      k: ['drive forward^8', 'drive^3.2', 'go forward^8', 'move forward^8', 'straight^3.2', 'drive straight^7', 'make it go^6', 'lesson 4^6', 'both motors^6', 'move^1.5', 'drive robot^7', 'move robot^7', 'make robot go^8', 'make robot move^8', 'make it drive^8',
          'run both motors^8', 'two motors forward^8', 'go straight^6', 'how do i drive^8', 'how to drive^8', 'make robot drive^8', 'robot move^6', 'get it moving^7', 'start driving^7', 'move car^6', 'robot go^6', 'wheels both^6'] },
    { id: 'code-turn', t: 'drive', q: 'How do I make the robot turn?',
      a: 'A robot turns when one wheel goes forward and the other goes back. In Lesson 5: Motor 1 Forward, Motor 2 Reverse, pause 400, then turn both motors off. You can also turn with only one motor on.',
      link: 'lesson5', rel: ['code-turn-amount', 'code-square'],
      k: ['turn^3.2', 'turn left^7', 'turn right^7', 'make it turn^8', 'turning^3.2', 'spin on the spot^9', 'spin around^7', 'left^1.5', 'right^1.5', 'lesson 5^6', 'corner^5', 'make robot turn^8', 'how to turn^8', 'rotate robot^7', 'turn robot^7', 'turn around^7',
          'go left^7', 'go right^7', 'steer^1.5', 'which way turn^6', 'turn on the spot^7', 'u turn^6', 'how do i turn^8', 'turn the robot^7', 'robot turn^7', 'one wheel back^7', 'spin the robot^6', 'swing^1.5', 'spin on spot^9'] },
    { id: 'code-turn-wrong', t: 'drive', q: 'It turns the wrong way',
      a: 'Swap Forward and Reverse between the two motors. Then download and try again. Which wheel is which depends on how you joined the clip leads.',
      link: 'lesson5', rel: ['code-turn', 't-backward'],
      k: ['wrong way turn^8', 'turns wrong^8', 'turn other way^8', 'turns left instead^8', 'turns right instead^8', 'opposite^5', 'turns the wrong way^9', 'wrong way^4', 'wrong direction turn^8', 'goes left not right^8', 'turns left^6', 'turns right^6', 'turn backwards^6', 'swap^1.5', 'swap motors^7', 'left and right mixed^8', 'other direction^6', 'mixed up^5', 'turns opposite^8', 'it turns the wrong way^9', 'want left^8', 'want right^8', 'turn right want left^10', 'turn left want right^10', 'turn right want left^12', 'turn left want right^12'] },
    { id: 'code-turn-amount', t: 'drive', q: 'How do I make a bigger or smaller turn?',
      a: 'Change the pause in the turn. A longer pause makes a bigger turn. A shorter pause makes a smaller turn. The right number depends on your robot, so change it a little and test.',
      link: 'lesson5', rel: ['code-square-corners', 'code-pause'],
      k: ['90 degrees^8', 'degrees^6', 'degree^6', 'angle^5', 'bigger turn^9', 'smaller turn^9', 'turn more^8', 'turn less^8', 'turns too far^8', 'turns too much^8', 'not enough^4', 'sharper^1.5', 'turn amount^7', 'exact turn^7', 'right angle^7', 'quarter turn^7',
          'turn too^6', 'turns too^7', 'turn 90^8', 'half turn^7', 'full turn^7', '180^1.5', '360^1.5', 'how far turn^8', 'turn size^7', 'turn bit^6', 'turn little^7', 'long turn^8', 'turn long^8'] },
    { id: 'code-square', t: 'drive', q: 'How do I drive a square?',
      a: 'Use "repeat 4 times". Inside it: both motors Forward, pause 800, then Motor 2 Reverse, pause 400. After the loop, turn both motors off. Press A and see if it is a square.',
      link: 'lesson6', rel: ['code-square-corners', 'code-turn'],
      k: ['square^7', 'drive a square^9', 'shape^1.5', 'rectangle^6', 'four sides^7', 'repeat^5', 'loop^5', 'repeat 4^8', 'lesson 6^7', 'for loop^6', 'again and again^3', 'drive in square^9', 'make square^8', 'triangle^5', 'draw square^8', 'repeat block^7', 'how repeat^7', 'make it repeat^8',
          'drive shape^7', 'robot square^8', 'path^1.5', 'repeat 4 times^9'] },
    { id: 'code-square-corners', t: 'drive', q: 'My square does not look like a square',
      a: 'Tune the turn pause (the 400) until the corners look square. Change the forward pause to make the square bigger or smaller. Change one number at a time, and test each time.',
      link: 'lesson6', rel: ['code-turn-amount', 't-curve'],
      k: ['not square^8', 'not a square^8', 'square wrong^8', 'corners^5', 'corner^5', 'wonky^6', 'crooked^6', 'uneven^6', 'tune^5', 'tuning^5', 'square bad^8', 'square not working^8', 'square not right^8', 'square wrong shape^8', 'square isnt^8', 'doesnt look square^9', 'not look square^9', 'bad square^8',
          'looks wrong^5', 'corners dont^7', 'is it a square^8', 'square messy^8', 'square not closing^8', 'doesnt close^7', 'doesnt end^5', 'ends in wrong place^8', 'not back to start^8', 'start point^6'] },
    { id: 'code-function', t: 'drive', q: 'How do I make my own function or course?',
      a: 'Open Advanced, then Functions, and click "Make a Function". Name it forward and put the forward blocks inside. Make another one called turn. Then call them in one "on button A pressed" block to drive your course.',
      link: 'lesson7', rel: ['code-square', 'code-forward'],
      k: ['function^7', 'functions^7', 'make function^8', 'call function^8', 'turnright^7', 'own course^8', 'challenge^6', 'obstacle^6', 'box^1.5', 'reuse^6', 'use again^6', 'lesson 7^7', 'my own course^8', 'turnleft^7', 'make a course^8', 'maze^5', 'custom^1.5',
          'make my own^7', 'plan path^7', 'plan a path^7', 'around a box^8', 'obstacle course^9', 'name a function^8', 'what is a function^9', 'advanced functions^8'] },
    { id: 'code-further', t: 'drive', q: 'How do I make it go further or less far?',
      a: 'Change the number in "pause (ms)". A bigger pause makes it go further. A smaller pause makes it go less far. Test it and change it a little at a time.',
      link: 'lesson4', rel: ['code-pause', 'code-change'],
      k: ['further^7', 'farther^7', 'go longer^7', 'longer^5', 'shorter^5', 'go further^8', 'drive further^8', 'less far^8', 'stop sooner^8', 'stop later^8', 'make it go far^8', 'distance^6', 'how far^6', 'go far^7', 'more distance^8', 'less distance^8', 'go less^6', 'drive less^7',
          'drive more^7', 'go more^6', 'shorter distance^8', 'longer distance^8', 'far^1.5', 'meter^1.5', 'metre^1.5', 'foot^1.5', 'feet^1.5', 'centimetre^1.5', 'cm^1.5', 'inches^1.5', 'go further^9', 'drive further^9', 'make it go further^10'] },
    { id: 'code-change', t: 'drive', q: 'What can I change to make it better?',
      a: 'Change the pause for how far it goes and how big a turn is. Change the speed to go faster or slower. Change Forward and Reverse to change direction. Change one thing at a time.',
      link: 'lesson4', rel: ['code-further', 'code-speed'],
      k: ['change^1.5', 'tweak^5', 'adjust^5', 'improve^5', 'make it better^8', 'what can i change^9', 'try this^6', 'customise^5', 'customize^5', 'experiment^5', 'what to change^9', 'what should i change^9', 'what do i change^9', 'better^1.5', 'fix numbers^6', 'which number^6', 'what numbers^6', 'play with^5', 'modify^5'] },

    // ── fix: fixing problems ───────────────────────────────────────────────────
    { id: 't-motor-nospin', t: 'fix', q: 'A motor does not spin',
      a: 'Check the power first. Check the clip leads are on tight, at Motor 1 or Motor 2. Check you added the Klip Motor extension and downloaded your newest program. Still stuck? Start a new project and build the lesson again.',
      link: ['step-connect', 'lesson3'], rel: ['t-button-nothing', 't-clips-fall'],
      k: ['motor not spin^9', 'motor not work^9', 'wont spin^8', 'wheel not turn^9', 'not move^6', 'wheel wont turn^9', 'dead motor^8', 'nothing moves^8', 'wont move^8', 'no movement^8', 'one wheel not^9', 'wheel not spin^9', 'wheels not^5', 'motors not^5', 'motor stopped^7', 'motor stuck^7',
          'robot not move^9', 'robot wont move^9', 'only one wheel^9', 'one wheel only^9', 'one motor not^9', 'no spin^7', 'not spinning^8', 'doesnt spin^8', 'motor dead^8', 'motor broken^8', 'doesnt work motor^9', 'wheel dead^8', 'wheels dont^8', 'not turning^7', 'motor not working^9',
          'robot not working^8', 'not driving^8', 'wont drive^8', 'wont go^7', 'not go^6', 'wont work^4', 'doesnt move^8', 'wheel doesnt^8', 'wheels dont turn^9', 'wheel not moving^9', 'robot dead^8', 'robot broken^8', 'nothing moves^8', 'one side not^9', 'side not work^9', 'side not^8'] },
    { id: 't-circle', t: 'fix', q: 'Both wheels spin but the robot goes in a circle',
      a: 'Both motors must go Forward to drive straight. If one is Reverse, the robot spins in a circle. Check both "motor on" blocks. If both say Forward and it still circles, swap Forward and Reverse on one of them, or check your clip leads in the booklet.',
      link: 'lesson4', rel: ['t-curve', 't-backward'],
      k: ['circle^8', 'in circles^9', 'goes round^8', 'spins around^8', 'spinning in place^9', 'round and round^9', 'keeps turning^8', 'turns by itself^8', 'goes in a circle^9', 'goes round and round^9', 'drive circle^8', 'circling^8', 'going round^8', 'spinning^5', 'keeps spinning^8', 'spin in circles^9',
          'spin in place^8', 'twirl^5', 'doughnut^5', 'donut^5', 'both wheels spin but^8', 'spin but^7', 'goes around^7', 'turning in circles^9', 'drives in circle^9'] },
    { id: 't-curve', t: 'fix', q: 'Why does it curve or drive different distances?',
      a: 'Two motors are never exactly the same, so one wheel can go a little faster. That makes the robot curve. Check that no wheel is rubbing. Try a slightly lower speed on the faster side, and test. The lessons say the right numbers depend on your robot.',
      link: 'lesson4', rel: ['t-circle', 't-wheel-rub'],
      k: ['curve^5', 'curves^5', 'curving^5', 'not straight^8', 'crooked^5', 'veer^5', 'goes to one side^9', 'pulls^5', 'drift^5', 'different distance^9', 'different distances^9', 'not same distance^9', 'same distance every time^9', 'inconsistent^7', 'bends^5', 'wobbles off^6', 'goes sideways^8',
          'leans^5', 'swerve^5', 'curves left^9', 'curves right^9', 'veers^5', 'goes off line^8', 'not straight line^8', 'drives crooked^9', 'every time different^8', 'different every time^9', 'not the same^6', 'distance different^8', 'goes different^7', 'random^1.5', 'inaccurate^1.5', 'accurate^1.5', 'wanders^5', 'pulls left^9', 'pulls right^9', 'drifts^5', 'bend^5', 'not go straight^9', 'not drive straight^9', 'not straight^8', 'wont go straight^9'] },
    { id: 't-backward', t: 'fix', q: 'The robot goes backward',
      a: 'Change Forward to Reverse in both "motor on" blocks. Then download and try again. If it only turns, check both blocks match.',
      link: 'lesson4', rel: ['code-direction', 't-circle'],
      k: ['backward^8', 'goes back^8', 'reverse instead^8', 'wrong direction^8', 'goes the wrong way^9', 'going backwards^9', 'drives backwards^9', 'goes backwards^9', 'back instead^8', 'wrong way^6', 'drive back^7', 'moves back^8', 'backwards^8', 'the wrong way^7',
          'goes opposite^8', 'drives wrong^8', 'goes in reverse^9', 'it goes back^8', 'goes the other way^9', 'goes wrong way^9', 'moving backward^9', 'back not forward^9', 'goes behind^7', 'it reverses^8', 'wrong direction robot^9', 'move reverse^8', 'robot reverse^7', 'drive reverse^8', 'in reverse^8'] },
    { id: 't-speed', t: 'fix', q: 'It is too fast or too slow',
      a: 'Change the speed number in the "motor on" blocks. It goes from 0 to 100. A smaller number is slower and a bigger number is faster. Try 20, 50 and 100 to see the difference.',
      link: 'lesson3', rel: ['code-speed', 't-curve'],
      k: ['too fast^9', 'too slow^9', 'so fast^8', 'so slow^8', 'slow down^8', 'speed up^8', 'slow^5', 'zoom^5', 'crawl^6', 'weak^1.5', 'faster^6', 'fast^5', 'so quick^7', 'way too fast^9', 'goes too fast^9', 'very slow^8', 'slowly^6', 'barely moves^8', 'lazy^1.5', 'sluggish^6', 'quick^1.5', 'rushes^6',
          'zooms^5', 'rocket^1.5', 'crashes^1.5', 'crash^1.5', 'hits wall^8', 'hit the wall^8', 'bump^1.5', 'bumps^1.5', 'too weak^8', 'too strong^8', 'power weak^8', 'not strong^7', 'weak motor^8', 'make it slower^9', 'make it faster^9', 'drives slowly^9', 'drives fast^8'] },
    { id: 't-button-nothing', t: 'fix', q: 'Nothing happens when I press a button',
      a: 'Did you click Download and put the file on the micro:bit? Download again after each change. Check the power is on. Check the program has an "on button A pressed" block with a "motor on" block inside it. Then press the right button.',
      link: ['lesson3', 'lesson0'], rel: ['t-nodownload', 't-motor-nospin'],
      k: ['nothing happens^9', 'button doesnt work^9', 'button not working^9', 'press button nothing^9', 'no response^8', 'doesnt react^8', 'doesnt work^6', 'not working^6', 'wont work^6', 'doesnt do anything^9', 'does nothing^9', 'nothing^1.5', 'button nothing^9', 'dead button^8',
          'pressed nothing^9', 'press a nothing^9', 'press b nothing^9', 'program not working^9', 'code not working^9', 'code doesnt work^9', 'code wont work^9', 'not respond^8', 'no reaction^8', 'does not react^8', 'i pressed^6', 'pressing^1.5', 'still nothing^9', 'nothing at all^9', 'my code doesnt^8', 'program doesnt^8',
          'doesnt start^8', 'not start^7', 'wont start^8', 'not running^7', 'not run^6', 'does not run^8', 'ignores^1.5', 'not responding^8', 'stopped working^8', 'no response from robot^9'] },
    { id: 't-nodownload', t: 'fix', q: 'The code will not download',
      a: 'Check the USB cable is plugged in at both ends. Look for the drive called MICROBIT, and try Download again. Still not working? Start a new project, build your blocks again and click Download.',
      link: 'lesson0', rel: ['mc-download', 't-button-nothing'],
      k: ['wont download^9', 'cant download^9', 'download not working^9', 'download failed^9', 'download error^9', 'microbit not showing^9', 'no microbit drive^9', 'usb not found^9', 'cant find microbit^8', 'not detected^8', 'connect failed^9', 'pairing failed^9', 'error^1.5', 'failed^1.5',
          'fails^1.5', 'download problem^9', 'cant send^7', 'wont send^8', 'wont transfer^8', 'download doesnt work^9', 'computer doesnt see^9', 'microbit not found^9', 'cant connect^8', 'wont connect^8', 'microbit not connect^9', 'no drive^7', 'usb problem^8', 'download stuck^9',
          'pairing not working^9', 'pair not working^9', 'not pairing^9', 'wont pair^9', 'download wont^9'] },
    { id: 't-extension', t: 'fix', q: 'The extension will not load',
      a: 'Check the computer is online. Click Advanced, then Extensions, and search for Kitronik Klip Motor again. Still not loading? Reload the page and try again.',
      link: 'lesson2', rel: ['ext-add', 'ext-missing'],
      k: ['extension wont load^9', 'extension not loading^9', 'cant add extension^9', 'extension error^9', 'extension failed^9', 'wont add^8', 'extension not work^9', 'cant install^8', 'install failed^9', 'extension problem^9', 'extension broken^9', 'no extensions^8', 'extension doesnt load^9', 'cant add klip^9', 'search finds nothing^9', 'search nothing^8', 'extension wont^9'] },
    { id: 't-clips-fall', t: 'fix', q: 'The clip leads keep falling off',
      a: 'Press each clip on firmly so it holds tight. Do not let the metal ends touch each other. If a clip keeps falling off, look at the booklet picture to check it is on the right part. Every clip must hold tight.',
      link: 'step-connect', rel: ['build-check', 'step-connect'],
      k: ['clips fall off^9', 'clip falls off^9', 'keeps falling off^9', 'lead falls^8', 'loose^6', 'clips loose^9', 'wire loose^9', 'comes off^7', 'come off^7', 'disconnect^7', 'disconnects^7', 'falls out^7', 'unplugs^7', 'slips^7', 'clip off^7', 'wires fall^8', 'wire falls off^9', 'wires come off^9',
          'wont stay on^9', 'wont hold^8', 'not tight^8', 'fall off^7', 'falls off^7', 'pops off^8', 'slides off^8', 'clip wont stay^9', 'clip wont grip^9', 'clips wont stay on^9', 'wont stay^7', 'clip keeps^8'] },
    { id: 't-wheel-rub', t: 'fix', q: 'A wheel rubs or wobbles',
      a: 'Check the wheel is pushed on straight and all the way. Check it is not touching the chassis. If it still wobbles or rubs, take the wheel off and push it on again. Look at the booklet picture for this step.',
      link: 'step-wheels', rel: ['part-wheels', 't-curve'],
      k: ['wheel rubs^9', 'rubbing^8', 'wobble^8', 'wobbles^8', 'wobbly^8', 'scraping^8', 'touching^5', 'wheel stuck^8', 'stuck wheel^8', 'wheel loose^9', 'wheel falls off^9', 'squeak^6', 'noisy^6', 'grinding^7', 'wheel wobbles^9', 'wheel comes off^9', 'wheel rubbing^9', 'rubs^7', 'rub^7', 'scrapes^7',
          'wheel not straight^9', 'bent wheel^9', 'wheel crooked^9', 'wheel falls^8', 'wheel wont stay^9', 'wheel slips^8', 'wheel pops off^9', 'loud^1.5', 'noise^1.5', 'clicking^1.5', 'clicks^1.5', 'grinds^7', 'jams^5', 'jammed^5', 'jam^5', 'tyre off^8', 'tyre falls^9', 'wheel fell off^9', 'wheel came off^9'] },

    // ── tidy-up ────────────────────────────────────────────────────────────────
    { id: 'tidy-up', t: 'kit', q: 'How do I tidy up at the end?',
      a: 'Use the parts checklist on the build page to count your parts. Keep small parts together, and put the kit back in the box.',
      link: 'build-parts', rel: ['parts-list', 'build-check'],
      k: ['tidy^7', 'tidy up^9', 'clean up^9', 'cleanup^9', 'put away^8', 'pack up^8', 'put things away^9', 'end of club^8', 'finished for the day^8', 'storage^6', 'store^1.5', 'where does it go^7', 'mess^5', 'messy^5', 'pack away^8', 'clean^5', 'put back^7', 'put robot away^9', 'leave robot^8', 'take home^7', 'take robot home^9', 'end^1.5', 'leaving^5', 'clear up^8', 'count parts^8', 'lost part^7', 'lose part^7'] },

    // ── help: getting help ─────────────────────────────────────────────────────
    { id: 'help-stuck', t: 'help', q: 'I am stuck. What can I do? Who can help?',
      a: 'Read the step again, slowly. Compare your work to the picture and your booklet. Start the step again, or build it again in a new project. Then ask a club member. Tell them what you tried and what happened.',
      link: ['code-trouble', 'build-trouble'], rel: ['help-restart', 'part-booklet'],
      k: ['stuck^7', 'need help^7', 'help me^6', 'i need help^8', 'ask someone^7', 'ask a club member^8', 'confused^6', 'give up^7', 'dont understand^8', 'too hard^7', 'dont get it^7', 'im lost^7', 'no idea^6', 'please help^7', 'cant do it^7', 'club member^8', 'club partner^8', 'partner^4', 'who can help^8', 'who do i ask^8', 'what can i do^6', 'what do i do^3', 'ask teacher^8', 'ask mr^8'] },
    { id: 'help-restart', t: 'help', q: 'How do I start a step or a lesson again?',
      a: 'Go Back to the step and do it again. In MakeCode, start a new project and build the lesson again. On the build page, take the last part off and put it on again. The "Start over" link at the bottom of the page clears your ticks.',
      link: ['code-lessons', 'build-order'], rel: ['help-stuck', 'help-saved'],
      k: ['start again^8', 'start over^8', 'do again^7', 'redo^6', 'try again^6', 'begin again^8', 'restart^7', 'reset^5', 'new project^6', 'build again^7', 'start lesson again^9', 'start step again^9', 'clear ticks^8', 'undo^4', 'go back^4', 'wrong step^6', 'made a mistake^8', 'mistake^6'] },
    { id: 'help-saved', t: 'help', q: 'Will it remember where I stopped?',
      a: 'Yes. The build and code pages remember your place and your ticks in this browser, on this computer. If you use another computer or a private window, you start at the beginning.',
      link: null, rel: ['help-restart', 'code-lessons'],
      k: ['remember^7', 'saved^4', 'save my place^9', 'where i stopped^9', 'lose my place^9', 'progress^6', 'come back^7', 'continue later^8', 'lost my progress^9', 'my ticks^8', 'ticks gone^9', 'locked^5', 'lesson locked^8', 'unlock^7', 'unlock lesson^9'] },
    { id: 'bot-what', t: 'help', q: 'What can you help with?',
      a: 'I am a helper that knows the Tech Club pages. I can answer questions about the robot kit, building it, MakeCode and the motors. I am not a person and not an AI. For anything else, check your booklet or ask a club member.',
      link: null, rel: ['parts-list', 'code-lessons'],
      k: ['topics^5', 'helper^4', 'help topics^7', 'what do you know^7', 'what questions^6'] },
    { id: 'bot-privacy', t: 'help', q: 'Does the helper save what I type?',
      a: 'No. Nothing you type is saved or sent anywhere. When you close or leave the page, it is gone.',
      link: null, rel: ['bot-what', 'help-stuck'],
      k: ['private^5', 'privacy^6', 'who sees^7', 'who can see^7', 'is it private^7', 'recorded^5', 'spy^5', 'see what i type^8', 'see my questions^8', 'save what i type^8'] },
    // ── mbit: Meet the micro:bit (the missions) ───────────────────────────────
    { id: 'mb-what', t: 'mbit', q: 'What features does the micro:bit have?',
      a: 'A micro:bit has 25 lights, buttons A and B, a touch logo, a speaker, a microphone, sensors and a radio. It can show pictures and words, play music, hear claps, feel shaking, sense light and temperature, and talk to other micro:bits. You tell it what to do with a program.',
      link: 'mb-features', rel: ['mb-parts', 'mb-v2'],
      k: ['features^10', 'feature^10', 'microbit features^12', 'capable^8', 'abilities^8', 'what does microbit have^10', 'what can microbit do^6', 'what does microbit do^6', 'what can it do^7', 'microbit can do^8', 'what can the microbit sense^9', 'how does microbit work^8', 'what is microbit for^8'] },
    { id: 'mb-v2', t: 'mbit', q: 'Which micro:bit do I have? Is it a V2?',
      a: 'All the club micro:bits are version 2 (V2). Look for the gold logo on the front, a tiny microphone hole near the top right of the lights, and a big black speaker on the back.',
      link: 'mb-v2', rel: ['mb-newparts', 'mb-parts'],
      k: ['v1^7', 'v2^7', 'version^4', 'which microbit^8', 'which version^9', 'old microbit^7', 'new microbit^7', 'what version^9', 'v1 or v2^11', 'notches^8', 'tell v1 v2^10', 'which one do i have^8', 'what microbit do i have^10', 'is mine v2^10', 'is mine v1^10', 'microbit version^10', 'how do i know which microbit^11', 'which microbit do i have^11', 'version 2^9', 'have v2^9'] },
    { id: 'mb-newparts', t: 'mbit', q: 'What do the touch logo, speaker and microphone do?',
      a: 'The gold logo is a touch button. The speaker plays notes, tunes and sounds. The microphone hears sounds, like claps. The missions show you how to use each one.',
      link: 'mb-features', rel: ['mb-logo', 'mb-music'],
      k: ['what does the speaker do^10', 'what is the speaker for^11', 'what is the microphone for^11', 'what is the logo for^11', 'what is the touch logo^11', 'does my microbit have a speaker^11', 'does my microbit have a microphone^11', 'does my board have a mic^10', 'what can the logo do^9', 'speaker on the back^9', 'new parts^8', 'what is the gold logo^10', 'gold logo^8', 'speaker^8', 'microphone^7', 'mic^6'] },
    { id: 'mb-parts', t: 'mbit', q: 'What are the parts of the micro:bit?',
      a: 'The front has the 25 lights, button A, button B and the gold edge pins. The USB end is at the top. On the back are the battery connector and the reset button. Look at the drawing on the Mission 0 screen.',
      link: 'mb-parts', rel: ['mb-v2', 'mb-leds'],
      k: ['parts of microbit^10', 'parts of the board^9', 'labels^5', 'what are the pins^8', 'edge pins^8', 'pins^4', 'gold edge^8', 'battery connector^8', 'usb end^7', 'label the board^9', 'pin 0^6', '3v^6', 'gnd^6', 'what is the gold part^9', 'draw microbit^7', 'microbit diagram^9', 'what are the holes^8', 'big holes^10', 'large pins^10', 'big pins^10', 'five holes^10', 'pin^4'] },
    { id: 'mb-leds', t: 'mbit', q: 'How do the lights on the micro:bit work?',
      a: 'There are 25 red lights in 5 rows of 5. Use "show icon" for pictures, "show string" for words and "show number" for numbers. The lights can also sense how bright the room is.',
      link: 'mb-name', rel: ['mb-temp', 'mc-hello'],
      k: ['led grid^9', '25 lights^9', 'how many lights^9', 'how many leds^10', 'how many led^10', 'light grid^8', 'led screen^8', '5x5^9', 'show number^8', 'show leds^8', 'draw picture^8', 'how do lights work^10', 'lights work^8', 'what are the lights^9', 'red lights^8', 'show icon^5', 'make a picture^7'] },
    { id: 'mb-ab', t: 'mbit', q: 'How do I use buttons A and B together?',
      a: 'Open Input and drag out "on button A pressed". Click the A and pick A+B. On the board, press both buttons at the same time. Each button block can have its own picture, like a mood badge.',
      link: 'mb-buttons', rel: ['mc-buttons', 'mb-shake'],
      k: ['both buttons^10', 'press both^10', 'buttons together^11', 'ab together^10', 'mood badge^9', 'badge^7', 'happy face button^8', 'two buttons at once^10', 'buttons at the same time^11', 'same time^8', 'b same time^11', 'press b same time^12', 'together^3'] },
    { id: 'mb-shake', t: 'mbit', q: 'How do I use shake and make a dice?',
      a: 'Open Input and drag out "on shake". Put "show number" inside it. Put "pick random 1 to 6" in the number box. In the simulator press the SHAKE button. On the board, shake it hard and quick.',
      link: 'mb-dice', rel: ['mb-ab', 'mb-temp'],
      k: ['shake^9', 'on shake^10', 'shake it^9', 'dice^9', 'roll dice^10', 'accelerometer^9', 'random number^9', 'pick random^10', 'randint^8', 'tilt^6', 'how do i make a dice^11', 'shake block^10', 'make it shake^8', 'shaking^8', 'random^7', 'roll a die^10', 'number from 1 to 6^10', 'when i shake^9', 'shake show number^12', 'shake to show number^12'] },
    { id: 'mb-chromebook', t: 'mbit', q: 'How do I download to the micro:bit on a Chromebook?',
      a: 'Plug the micro:bit in with the USB cable. Click Download. The first time, click Next, then Pair, pick BBC micro:bit CMSIS-DAP, click Connect, then Download. After that, Download goes straight to the board.',
      link: ['mb-pair', 'mb-nodl'], rel: ['mb-pairing', 'mb-file'],
      k: ['chromebook^9', 'chromebook download^13', 'download chromebook^13', 'pair chromebook^13', 'webusb^11', 'one click download^11', 'chrome^3', 'download microbit chromebook^14', 'put program microbit chromebook^14', 'chromebook microbit^12', 'chrome book^9', 'use chromebook^11', 'first program on microbit^8', 'send my first program^9', 'get code on microbit chromebook^14'] },
    { id: 'mb-pairing', t: 'mbit', q: 'What do the pairing boxes mean?',
      a: 'The first box says Connect your micro:bit. Click Next. The second says Pair your micro:bit. Click Pair, pick the micro:bit in the list at the top, and click Connect. The last box says Connected, so click Download.',
      link: 'mb-pair', rel: ['mb-chromebook', 'mb-file'],
      k: ['pairing box^11', 'pairing^8', 'pair^7', 'click pair^11', 'after pair^10', 'confusing^6', 'pair box^11', 'pair button^10', 'what is pairing^11', 'cmsis dap^10', 'list at top^9', 'which device do i pick^10', 'box says connected^11', 'what does pair mean^11', 'pairing window^11', 'pairing dialog^11', 'popup^7', 'pop up^7', 'box says pair^11', 'device list^9', 'select device^9', 'pairing boxes^11'] },
    { id: 'mb-file', t: 'mbit', q: 'How do I download as a file (no pairing)?',
      a: 'Click the three dots next to Download, then Download as File. A .hex file goes to your Downloads. Open the Files app and drag the file onto the drive called MICROBIT. Check on your screen: the drive shows when the micro:bit is plugged in.',
      link: 'mb-nodl', rel: ['mb-chromebook', 'mb-cable'],
      k: ['download as file^13', 'hex file^11', 'hex^7', 'files app^11', 'drag file^10', 'drag and drop^10', 'drag the file^11', 'drag onto microbit^11', 'copy file^8', 'file way^11', 'without pairing^11', 'no pairing^11', 'downloads folder^9', 'three dots^9', 'copy to microbit drive^12', 'put file on microbit^12', 'skip pairing^11', 'dont want to pair^11', 'drag hex^12'] },
    { id: 'mb-reset', t: 'mbit', q: 'How do I reset the micro:bit?',
      a: 'Press the reset button on the back of the board. It starts your program again from the beginning. To switch the board off, hold it about 4 seconds.',
      link: 'mb-parts', rel: ['mb-nothing', 'mb-sadface'],
      k: ['reset button^11', 'reset microbit^11', 'restart microbit^10', 'start program again^10', 'restart program^10', 'power button^8', 'turn off microbit^9', 'switch off microbit^9', 'where is the reset button^12', 'press reset^10', 'run program again^10', 'restart the microbit^11', 'reset the microbit^11', 'reset my microbit^11'] },
    { id: 'mb-nothing', t: 'mbit', q: 'My program downloaded but nothing happens',
      a: 'Press the reset button on the back. Did you click Download after your last change? Check that your blocks are inside the right block, like "on button A pressed". Then Download again.',
      link: 'mb-nodl', rel: ['mb-reset', 'mb-simboard'],
      k: ['downloaded nothing happens^13', 'downloaded but nothing^13', 'nothing on the lights^11', 'no lights^9', 'lights off^9', 'blank screen^10', 'nothing on screen^10', 'downloaded nothing^12', 'nothing shows on microbit^12', 'microbit shows nothing^12', 'microbit blank^11', 'screen is empty^10', 'old program^9', 'still shows old^11', 'did not change^9', 'still the old program^12'] },
    { id: 'mb-sadface', t: 'mbit', q: 'Why does my micro:bit show a sad face and a number?',
      a: 'A sad face and then a number means the board could not run your program. Write down the number and press reset. Fix your blocks, then Download again.',
      link: 'mb-nodl', rel: ['mb-reset', 'mb-nothing'],
      k: ['sad face^10', 'frowny^10', 'frown face^10', 'error number^10', 'error code^10', 'panic^9', 'number after sad face^12', '927^11', 'sad face number^12', 'unhappy face^10', 'frowning^10', 'sad microbit^10', 'number after the face^11'] },
    { id: 'mb-simboard', t: 'mbit', q: 'Why does it work in the simulator but not on my micro:bit?',
      a: 'The pretend micro:bit is a guide. The real board is the truth. Some things only work on a real board, like radio. Check that you downloaded your newest program, and that your blocks work on your kind of board.',
      link: 'mb-nodl', rel: ['mc-sim', 'mb-nothing'],
      k: ['simulator different^13', 'simulator works but microbit doesnt^14', 'works on screen not board^13', 'works in simulator^12', 'sim works^10', 'different from simulator^13', 'simulator not same^13', 'works on the screen but not on the board^14', 'works in makecode but not microbit^14', 'works in simulator not real^14', 'simulator ok board not^13', 'not the same as simulator^13', 'different makecode^11', 'real microbit different^13', 'real microbit^9', 'real board^8', 'real board different^13', 'different^6'] },
    { id: 'mb-radio', t: 'mbit', q: 'How do I send a message to another micro:bit?',
      a: 'Use the Radio blocks: "radio set group", "radio send string" and "on radio received". Both boards need the same group number and the same program. Test it on real boards. See Mission 6.',
      link: 'mb-radio', rel: ['mb-radio-group', 'mb-radio-boards'],
      k: ['radio^9', 'send message^10', 'talk to another microbit^12', 'two microbits^8', 'send to other microbit^12', 'wireless^8', 'receive message^9', 'radio send^10', 'on radio received^11', 'send number^7', 'send string^8', 'message between microbits^12', 'microbits talk^11', 'send a message^10', 'send text to another microbit^12', 'radio blocks^11'] },
    { id: 'mb-radio-group', t: 'mbit', q: 'What is a radio group number?',
      a: 'The group is like a channel number. Boards on the same group hear each other. Pick a number from 0 to 255. Both boards must use the same number. If you do not set one, the board uses group 0.',
      link: 'mb-radio-set', rel: ['mb-radio', 'mb-radio-boards'],
      k: ['radio group^12', 'group number^12', 'same group^12', 'set group^10', 'channel^7', 'group id^10', 'what is group^10', 'two microbits dont talk^13', 'radio not working^12', 'dont talk^9', 'wont receive^9', 'not receiving^9', 'no message received^11', 'radio doesnt work^12', 'cant hear^8', 'other microbit shows nothing^12', 'which group^11', 'different group^12', 'radio set group^13', 'microbits not talking^12'] },
    { id: 'mb-radio-boards', t: 'mbit', q: 'Do I need two micro:bits for radio?',
      a: 'Yes. Radio needs two boards. Work with another pair so each pair has one board, or use a second board from your club. Both boards get the same program. Test on real boards.',
      link: 'mb-radio', rel: ['mb-radio-group', 'mb-radio'],
      k: ['need two microbits^12', 'one microbit radio^12', 'only one microbit^12', 'second microbit^10', 'two boards^10', 'another pair^9', 'test radio alone^12', 'one microbit only^12', 'only have one microbit^13', 'do we need two^11', 'need another microbit^12', 'radio with one microbit^13', 'radio two microbits^13', 'radio need two^13', 'radio two boards^13', 'two microbits radio^13', 'one board^10', 'just one board^11', 'radio one board^13'] },
    { id: 'mb-temp', t: 'mbit', q: 'How do I show the temperature or the light level?',
      a: 'Open Input. Put "temperature (°C)" or "light level" inside a "show number" block. The first light number is 0. After that it shows the real number, from 0 (dark) to 255 (bright).',
      link: 'mb-sensors', rel: ['mb-leds', 'mb-shake'],
      k: ['temperature^10', 'temp^8', 'light level^10', 'light sensor^10', 'thermometer^9', 'compass^9', 'compass heading^10', 'how bright^8', 'sense light^9', 'measure temperature^11', 'room temperature^10', 'sensors^8', 'sensor^7', 'celsius^9', 'which way am i facing^10', 'how dark^8', 'cover the board^9', 'bright^6', 'brightness^6', 'dark^5', 'how bright is it^10'] },
    { id: 'mb-react', t: 'mbit', q: 'How do I make the reaction game and use a variable?',
      a: 'Click Make a Variable and call it start. Button A waits a random time, shows a target, and sets start to running time (ms). Button B shows running time (ms) minus start.',
      link: 'mb-react', rel: ['mb-shake', 'mb-temp'],
      k: ['reaction game^11', 'reaction time^11', 'running time^10', 'timer^8', 'stopwatch^9', 'how fast^6', 'variable^9', 'make variable^10', 'what is a variable^12', 'set variable^10', 'score^5', 'best time^9', 'how do i use a variable^12', 'make a variable^11', 'game with timer^11', 'time how fast i press^12'] },
    { id: 'mb-speed', t: 'mbit', q: 'How do I make my name scroll faster or slower?',
      a: 'Use JavaScript. Add a number after the name, like basic.showString("Sam", 80). A small number is fast. A big number is slow. The block has no box for speed.',
      link: 'mb-name', rel: ['mc-hello', 'mc-blocks-js'],
      k: ['scroll faster^12', 'scroll slower^12', 'scroll speed^12', 'speed of text^11', 'text faster^11', 'slow text^10', 'name faster^11', 'change scroll speed^13', 'interval^8', 'name scrolls too fast^13', 'name too slow^12', 'make name go faster^13', 'words faster^11', 'text speed^11', 'scrolls too fast^12', 'scrolls too slow^12', 'name slower^13', 'make name slower^13', 'slower name^13', 'name go slower^13'] },
    { id: 'mb-share', t: 'mbit', q: 'How do I share my project?',
      a: 'In MakeCode, click the Share button at the top right. Give your project a title and click Share Project. You get a link. Anyone with the link can open and copy your project. Use a project title, not your full name.',
      link: 'mb-capstone', rel: ['mb-save', 'mb-roles'],
      k: ['share^10', 'share link^11', 'share project^11', 'send my project^9', 'show my project^9', 'link to my project^11', 'share button^11', 'publish^8', 'give my code to a friend^11', 'send my code^9', 'share my program^11', 'show friends my program^10'] },
    { id: 'mb-save', t: 'mbit', q: 'Where is my project? How do I save it?',
      a: 'MakeCode keeps your project in this browser on this Chromebook. Give your project a name at the bottom of the screen so you can find it. On another Chromebook it will not be there.',
      link: 'mb-open', rel: ['help-saved', 'mb-share'],
      k: ['lost my project^11', 'where is my project^11', 'save project^10', 'save my code^10', 'saving^8', 'my code disappeared^11', 'missing project^11', 'open old project^10', 'projects list^10', 'find my project^11', 'project go^10', 'old project^10', 'disappeared^8', 'vanished^8', 'how do i save^10'] },
    { id: 'mb-roles', t: 'mbit', q: 'What are Driver and Coach?',
      a: 'The Driver has the keyboard and the board. The Coach reads each step out loud and checks the picture. Swap roles at the check screen. Next mission, the partner who did not drive last time drives first.',
      link: 'mb-welcome', rel: ['mb-missions', 'help-stuck'],
      k: ['coach^11', 'driver and coach^13', 'driver coach^13', 'switch roles^11', 'swap roles^11', 'who types^9', 'who holds the board^10', 'pair work^9', 'take turns^9', 'who drives^11', 'what does the coach do^12', 'what does the driver do in the pair^13', 'driver^4', 'driver pair^10', 'driver role^12', 'what does the driver do^8', 'roles^8'] },
    { id: 'mb-maint', t: 'mbit', q: 'What is the MAINTENANCE drive?',
      a: 'If you see a drive called MAINTENANCE and not MICROBIT, unplug the USB cable and plug it in again. Do not press the reset button while you plug it in. Then look for MICROBIT.',
      link: 'mb-nodl', rel: ['mb-cable', 'mb-file'],
      k: ['maintenance^13', 'maintenance drive^13', 'maintenance mode^13', 'drive says maintenance^13', 'drive called maintenance^13'] },
    { id: 'mb-cable', t: 'mbit', q: 'Which USB cable do I use?',
      a: 'Use a micro-USB cable that carries data. Some cables only give power, so the computer will not see the board. Try another cable or another USB port.',
      link: 'mb-nodl', rel: ['mb-file', 'mb-maint'],
      k: ['usb cable^9', 'which cable^10', 'what cable^10', 'micro usb^10', 'charge only cable^11', 'cable only charges^11', 'power only^9', 'cable doesnt work^10', 'another port^8', 'usb port^8', 'which usb^10', 'wrong cable^10', 'bad cable^10', 'cable wont work^10', 'cable for microbit^11'] },
    // ── mbit: Getting started (power up), the touch logo, music and the microphone ───────────
    { id: 'mb-power', t: 'mbit', q: 'How do I switch on my micro:bit (battery pack)?',
      a: 'Put 2 AAA batteries in the battery pack. Plug the pack into the battery connector on the back of the micro:bit. It switches on by itself. You can also use the USB cable.',
      link: ['mb-power-on', 'mb-power'], rel: ['mb-batt', 'mb-off'],
      k: ['power microbit^10', 'switch on microbit^12', 'turn on microbit^11', 'power on microbit^11', 'battery pack^9', 'microbit batteries^11', 'aaa^6', 'how to power microbit^11', 'power up^9', 'power up and play^12', 'start microbit^8', 'plug in battery^9', 'battery connector^9', 'run on batteries^9', 'without usb^8', 'without computer^8', 'battery microbit^10'] },
    { id: 'mb-batt', t: 'mbit', q: 'The battery pack does not switch on my micro:bit',
      a: 'Look at the + and - marks in the pack. Are the 2 AAA batteries the right way round? Is the plug all the way in the battery connector? Try new batteries, or use the USB cable.',
      link: 'mb-power-on', rel: ['mb-power', 'mb-cable'],
      k: ['battery pack not working^12', 'battery pack wont work^12', 'batteries dead^10', 'batteries wrong way^11', 'flat batteries^10', 'no power^9', 'batteries not working^11', 'microbit wont turn on^10', 'battery not working^11', 'wont switch on^10', 'wont turn on^9', 'dead battery^10', 'battery pack broken^11'] },
    { id: 'mb-off', t: 'mbit', q: 'How do I turn the micro:bit off?',
      a: 'Hold the reset button on the back until the lights go out. That takes about 4 seconds. To switch it on again, unplug the battery pack and plug it in again.',
      link: 'mb-power-off', rel: ['mb-reset', 'mb-power'],
      k: ['turn off microbit^12', 'switch off^10', 'power off^11', 'shut off^9', 'turn off^8', 'turn it off^9', 'how do i turn off^10', 'hold reset^11', 'switch it off^10', 'turn microbit off^12', 'save the batteries^9', 'save batteries^9', 'off button^9', 'power button^9', 'where is the off^10'] },
    { id: 'mb-meet', t: 'mbit', q: 'What is the program that is already on my micro:bit?',
      a: 'New micro:bits come with a "meet the micro:bit" program. It shows a heart, then an arrow or the letter A. Press A and try the list: buttons, shake, the logo, tilt and clap.',
      link: ['mb-explore', 'mb-power-heart'], rel: ['mb-noheart', 'mb-power'],
      k: ['meet the microbit program^12', 'pre loaded^10', 'preloaded^10', 'already on microbit^10', 'already on the microbit^10', 'built in program^10', 'program on it already^10', 'explore^7', 'heart on start^9', 'what does the microbit do when i switch it on^10', 'arrow^7', 'letter a^8', 'when i plug it in^7', 'tilt dots^9', 'two dots^9', 'heart connect^11', 'heart power^11', 'heart start^11', 'what should i try^7'] },
    { id: 'mb-noheart', t: 'mbit', q: 'My micro:bit does not show a heart',
      a: 'A micro:bit that was used before may have a different program. That is fine. Press reset once, then move on. You put your own program on it in the next missions.',
      link: 'mb-power-heart', rel: ['mb-meet', 'mb-power'],
      k: ['no heart^12', 'dont see heart^12', 'heart not showing^12', 'does not show a heart^12', 'not show heart^12', 'microbit not new^9', 'old program^8', 'different program^8', 'nothing on lights when plugged in^9', 'no heart on start^12', 'missing heart^11', 'where is the heart^11', 'it doesnt show a heart^12'] },
    { id: 'mb-stages', t: 'mbit', q: 'What are the 4 steps at the top of the missions?',
      a: 'The 4 steps are 1 Meet it, 2 Power up and play, 3 Get coding and 4 Keep going. The step you are in is lit up. A tick means you finished it.',
      link: 'mb-stages', rel: ['mb-missions', 'mb-roles'],
      k: ['4 steps^10', 'four steps^10', 'steps at the top^11', 'stepper^10', 'progress bar^8', 'bar at the top^9', 'getting started^10', 'what are the steps^9', 'what do the numbers at the top mean^11', 'numbers at the top^10', 'step bar^10'] },
    { id: 'mb-logo', t: 'mbit', q: 'How do I use the touch logo?',
      a: 'Open Input and drag out "on logo pressed". Put blocks inside it. They run when you touch the gold logo with a finger and let go. Pick "touched" to react the moment your finger lands.',
      link: ['mb-logo-event', 'mb-logo'], rel: ['mb-logo-nothing', 'mb-ab'],
      k: ['touch logo^12', 'logo pressed^12', 'on logo pressed^12', 'touch the logo^11', 'logo button^10', 'logo touch^11', 'logo is pressed^11', 'use the logo^10', 'logo event^10', 'tickle^6', 'pet^5', 'touch sensor^9', 'logo as a button^11', 'third button^8', 'touch it^7', 'logo^6', 'touch button^9', 'touch pet^9', 'long pressed^9', 'logo touched^10'] },
    { id: 'mb-logo-nothing', t: 'mbit', q: 'The touch logo does nothing',
      a: 'Touch the gold logo with one finger and let go. Is your block inside "on logo pressed"? Did you Download again? Press reset and try again.',
      link: 'mb-logo-event', rel: ['mb-logo', 'mb-nothing'],
      k: ['logo does nothing^13', 'logo not working^13', 'logo wont work^13', 'touch not working^11', 'touching the logo does nothing^13', 'logo doesnt react^12', 'logo not responding^12', 'logo no response^11', 'logo doesnt work^13', 'cant touch the logo^11'] },
    { id: 'mb-music', t: 'mbit', q: 'How do I play a note or a tune?',
      a: 'Open Music. Use "play tone" for one note, or "play melody" for a tune. Put it inside a button block. The sound comes from the speaker on the back of the micro:bit.',
      link: ['mb-music', 'mb-volume'], rel: ['mb-volume', 'mb-stopmusic'],
      k: ['play music^12', 'play a note^11', 'play a tune^11', 'play tone^12', 'play melody^12', 'make music^11', 'music block^11', 'make a song^10', 'melody^8', 'tune^8', 'make sound^8', 'play sound^8', 'play speaker^11', 'speaker play^11', 'sound speaker^11', 'music speaker^11', 'sound on microbit^9', 'music maker^11', 'different tune^9', 'tune on each button^11', 'music^8', 'song^8', 'make noise^8', 'beep^8', 'buzz^7'] },
    { id: 'mb-volume', t: 'mbit', q: 'Why is my micro:bit so loud? How do I make it quieter?',
      a: 'Use "set volume" in "on start". The number goes from 0 (silent) to 255 (the loudest). Try 50. A table of micro:bits gets loud, so take turns.',
      link: 'mb-volume', rel: ['mb-music', 'mb-nosound'],
      k: ['too loud^12', 'so loud^12', 'volume^11', 'set volume^12', 'quieter^11', 'make it quiet^11', 'turn down^10', 'lower the volume^11', 'louder^9', 'turn it up^9', 'quiet^8', 'loud^9', 'microbit loud^12', 'microbit quiet^12', 'how loud^7', 'sound too loud^12', 'mute^9', 'noisy^8', 'volume down^11', 'volume up^11', 'speaker too loud^12', 'ear^6', 'soft^6'] },
    { id: 'mb-nosound', t: 'mbit', q: 'There is no sound from my micro:bit',
      a: 'Is there a "play" block inside your program? Is the volume more than 0? Try 50 or 100. Download again, then press reset and press the button again.',
      link: ['mb-volume', 'mb-music'], rel: ['mb-volume', 'mb-nothing'],
      k: ['no sound^12', 'no music^12', 'not making sound^12', 'wont play^10', 'silent^8', 'nothing plays^10', 'speaker not working^12', 'speaker silent^11', 'no noise^10', 'music not working^12', 'sound not working^12', 'no sound from speaker^12', 'doesnt make a sound^12', 'no tune^11', 'cant hear the music^12', 'cant hear it^8'] },
    { id: 'mb-stopmusic', t: 'mbit', q: 'How do I stop the music?',
      a: 'Use the "stop all sounds" block from Music. Put it in a button block, like A+B. Or press the reset button on the back.',
      link: 'mb-music', rel: ['mb-volume', 'mb-reset'],
      k: ['stop music^13', 'stop the music^13', 'stop all sounds^13', 'stop sound^12', 'stop the sound^12', 'stop the song^12', 'music wont stop^13', 'sound wont stop^13', 'how to stop playing^11', 'stop melody^12', 'stop the tune^12', 'tune wont stop^13', 'stop the noise^11', 'make the music stop^13', 'make it stop playing^12'] },
    { id: 'mb-tempo', t: 'mbit', q: 'How do I make a tune faster or slower?',
      a: 'Use "set tempo to" from Music. Tempo means beats per minute. A big number is fast. A small number is slow. Try 200, then try 80.',
      link: 'mb-tempo', rel: ['mb-music', 'mb-volume'],
      k: ['tempo^12', 'set tempo^13', 'change tempo^13', 'beats per minute^12', 'bpm^12', 'tune faster^12', 'tune slower^12', 'music faster^12', 'music slower^12', 'speed up the music^12', 'slow down the music^12', 'play slow^12', 'play fast^12', 'play slower^12', 'faster tune^12', 'faster song^12', 'slower song^12', 'speed of the music^12', 'speed of the song^12', 'make the song faster^12'] },
    { id: 'mb-clap', t: 'mbit', q: 'How do I count claps?',
      a: 'Make a variable called claps. Put "change claps by 1" inside "on loud sound" from Input. Show the number with "show number". Clap to test.',
      link: ['mb-clap', 'mb-sound-sim'], rel: ['mb-threshold', 'mb-nohear'],
      k: ['count claps^13', 'clap counter^13', 'clap^10', 'claps^10', 'on loud sound^13', 'loud sound^12', 'hear a clap^12', 'detect clap^12', 'detect sound^11', 'microphone^5', 'mic^4', 'clap lights^11', 'count sounds^10', 'sound event^10', 'count the claps^13', 'hear sound^10', 'hear a sound^10', 'microbit hear^12', 'clap switch^10'] },
    { id: 'mb-soundlevel', t: 'mbit', q: 'What is the sound level? How do I make a noise meter?',
      a: 'The sound level is a number from 0 (quiet) to 255 (loud). Use "sound level" from Input. Put it in "plot bar graph of" with 255 in "up to" to make a noise meter.',
      link: 'mb-noise', rel: ['mb-clap', 'mb-threshold'],
      k: ['sound level^13', 'noise meter^13', 'noise level^12', 'how loud is it^11', 'measure sound^12', 'measure noise^12', 'plot bar graph^11', 'bar graph^10', 'decibel^10', 'loudness^11', 'volume meter^11', 'show how loud^11', 'how noisy^11', 'noise^7', 'loud meter^12', 'sound meter^12'] },
    { id: 'mb-threshold', t: 'mbit', q: 'What is the loud sound threshold?',
      a: 'The threshold is how loud a sound must be to count as loud. It starts at 128. A bigger number needs a louder sound. Use "set loud sound threshold" from Input, in the part called more.',
      link: 'mb-threshold', rel: ['mb-nohear', 'mb-toomuch'],
      k: ['threshold^13', 'sound threshold^13', 'set loud sound threshold^13', 'how loud is loud^12', 'loud threshold^13', '128^7', 'more sensitive^10', 'less sensitive^10', 'sensitivity^10', 'sensitive^9', 'change how loud^10', 'quiet sound^8', 'quiet threshold^13', 'what number is loud^11'] },
    { id: 'mb-nohear', t: 'mbit', q: 'My micro:bit does not hear my clap',
      a: 'Clap closer and harder. Is "on loud sound" in your program? Did you Download again? Try a smaller number in "set loud sound threshold", like 80.',
      link: 'mb-threshold', rel: ['mb-threshold', 'mb-clap'],
      k: ['not hear clap^14', 'doesnt hear my clap^14', 'clap not working^13', 'clap doesnt count^13', 'clap not counted^13', 'not detect clap^13', 'does not hear^12', 'microphone not working^13', 'mic not working^13', 'not hearing^11', 'wont detect sound^12', 'clap wont work^13', 'doesnt hear me^12', 'notice clap^13', 'not notice^11', 'cant hear my clap^14', 'clap not detected^13', 'ignores my clap^13', 'doesnt detect clap^13'] },
    { id: 'mb-toomuch', t: 'mbit', q: 'It counts claps when nobody clapped',
      a: 'A noisy room can look loud to the board. Use a bigger number in "set loud sound threshold", like 200. Stand away from other boards.',
      link: 'mb-threshold', rel: ['mb-threshold', 'mb-nohear'],
      k: ['counts by itself^13', 'counts too much^13', 'counts too many^13', 'too sensitive^13', 'keeps counting^13', 'nobody clapped^13', 'counting when quiet^13', 'noisy room^11', 'goes off by itself^12', 'triggers by itself^12', 'counts without clap^13', 'counts when no one claps^13', 'extra counts^12', 'counts too fast^12'] },
    { id: 'mb-mic', t: 'mbit', q: 'Where is the microphone? What is the little light?',
      a: 'The microphone is the tiny hole near the top right of the lights, on the front. It hears sounds, like claps. A small light shows when the board is listening. Check on your board.',
      link: ['mb-v2', 'mb-parts'], rel: ['mb-clap', 'mb-newparts'],
      k: ['where is the microphone^13', 'where is the mic^13', 'microphone hole^12', 'mic hole^12', 'microphone light^12', 'mic light^11', 'little light near logo^10', 'tiny hole^10', 'small hole^9', 'where does it hear^11', 'microphone^10', 'mic^8', 'where is the speaker^12', 'speaker on the back^10'] },
    { id: 'mb-missions', t: 'mbit', q: 'Where are the micro:bit missions?',
      a: 'The Meet the micro:bit page has 13 missions, from Mission 0 to Mission 12. Finish one to open the next. Then you build and code the robot.',
      link: 'mb-map', rel: ['mb-roles', 'mb-what'],
      k: ['microbit missions^12', 'missions^9', 'mission^7', 'where are the missions^12', 'what missions are there^12', 'start here^9', 'meet the microbit^12', 'all missions^12', 'which mission^9', 'what do we do first^8', 'before the robot^10', 'do i have to do the missions^12', 'skip missions^11', 'mission locked^11', 'how many missions^12'] }

  ];

  // ───────────────────────────────────────────────────────────────────────────────────────────
  // THE MATCHER (plain JavaScript, same answer every time for the same text)
  // ───────────────────────────────────────────────────────────────────────────────────────────
  var STOPSET = {}; STOP.forEach(function (w) { STOPSET[w] = 1; });

  // Cut the ends off a word so that plurals and -ing / -ed match: wheels = wheel, spinning = spin, drive = driving.
  function stem(w) {
    if (w.length <= 3) return w;
    if (/ies$/.test(w) && w.length > 4) w = w.slice(0, -3) + 'y';
    else if (/(ches|shes|sses|xes)$/.test(w)) w = w.slice(0, -2);
    else if (/[^su]s$/.test(w) && !/ss$/.test(w)) w = w.slice(0, -1);
    if (w.length > 5 && /ing$/.test(w)) w = w.slice(0, -3);
    else if (w.length > 4 && /ed$/.test(w) && !/eed$/.test(w)) w = w.slice(0, -2);
    if (/([b-df-hj-np-tv-z])\1$/.test(w) && !/(ll|ss|zz)$/.test(w)) w = w.slice(0, -1);
    if (w.length > 3 && /e$/.test(w)) w = w.slice(0, -1);
    return w;
  }

  var STEMMAP = {};
  Object.keys(SYN).forEach(function (canon) {
    var c = stem(canon);
    SYN[canon].split(' ').forEach(function (v) {
      v = v.replace(/'/g, '');
      if (v) STEMMAP[stem(v)] = c;
    });
  });

  // Turn text into a list of words. Returns [] for text with no words in it.
  function tokens(text) {
    var s = String(text == null ? '' : text).slice(0, MAX_LEN).toLowerCase();
    s = s.replace(/[‘’`´]/g, "'");
    s = s.replace(/\b(do|does|did|is|are|was|were|can|could|would|should|will|has|have|had)\s+not\b/g, ' not ')
         .replace(/\b(can't|cannot|can not)\b/g, ' not ')
         .replace(/n't\b/g, ' not ').replace(/'/g, '')
         .replace(/kitronik_klip_motor/g, ' kitronikklipmotor ')
         .replace(/micro[\s:_\-]*bit/g, ' microbit ')
         .replace(/make[\s_\-]*code/g, ' makecode ')
         .replace(/ping[\s_\-]*pong/g, ' pingpong ')
         .replace(/rubber[\s_\-]*band/g, ' rubberband ')
         .replace(/screw[\s_\-]*driver/g, ' screwdriver ')
         .replace(/([a-z])(\d)/g, '$1 $2').replace(/(\d)([a-z])/g, '$1 $2')
         .replace(/[^a-z0-9]+/g, ' ');
    var out = [];
    s.split(' ').forEach(function (w) {
      if (!w || STOPSET[w]) return;
      out.push(w);
    });
    return out;
  }

  function norm(w) {
    var s = stem(w);
    return STEMMAP[s] || s;
  }

  // distance between two words (one change, a swap, an insert or a delete each count 1)
  function dist(a, b) {
    var i, j, d = [];
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 1; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }

  // Prepare the entries once: their keywords go through the same steps as the student's words.
  var VOCAB = {};       // every word the entries know (after norm) -> true
  var DF = {};          // word -> how many entries use it
  var PREP = ENTRIES.map(function (e) {
    var seen = {}, used = {};
    var kws = [];
    e.k.forEach(function (raw) {
      var m = /^(.*?)(?:\^(\d+(?:\.\d+)?))?$/.exec(raw);
      var ws = tokens(m[1]).map(norm);
      if (!ws.length) return;
      // a phrase that lost words (small words are ignored) is no longer specific: it can not count for more than a plain word
      var asked = m[1].trim().split(/\s+/).length;
      if (ws.length === 1 && asked > 1 && m[2] && parseFloat(m[2]) > 1.5) m[2] = '1.5';
      var key = ws.join(' ');
      if (seen[key]) {                       // the same words twice: keep the stronger weight
        if (m[2]) seen[key].weight = Math.max(seen[key].weight == null ? 0 : seen[key].weight, parseFloat(m[2]));
        return;
      }
      ws.forEach(function (w) { VOCAB[w] = true; if (!used[w]) { used[w] = 1; DF[w] = (DF[w] || 0) + 1; } });
      var kw = { w: ws, weight: m[2] ? parseFloat(m[2]) : null };
      seen[key] = kw;
      kws.push(kw);
    });
    return kws;
  });
  var N = ENTRIES.length;
  PREP.forEach(function (kws) {
    kws.forEach(function (kw) {
      if (kw.weight != null) return;
      if (kw.w.length === 1) kw.weight = 2 * (0.5 + Math.log(N / DF[kw.w[0]]) / Math.log(N));
      else kw.weight = kw.w.length === 2 ? 4 : kw.w.length === 3 ? 6 : 7;
    });
  });
  var VOCAB_LIST = Object.keys(VOCAB).sort();

  // Words not in the entries may be spelling mistakes: swap in the closest word the entries know.
  function fix(raw, n) {
    if (VOCAB[n] || raw.length < 5 || n.length < 4 || /^\d+$/.test(n)) return n;
    var best = null, bd = 99, i, v, d;
    var limit = n.length >= 9 ? 2 : 1;
    for (i = 0; i < VOCAB_LIST.length; i++) {
      v = VOCAB_LIST[i];
      if (v.length < 4 || v.charAt(0) !== n.charAt(0) || Math.abs(v.length - n.length) > limit) continue;
      d = dist(n, v);
      if (d <= limit && d < bd) { bd = d; best = v; }
    }
    return best || n;
  }

  function queryWords(text) {
    return tokens(text).map(function (w) { return fix(w, norm(w)); });
  }

  // Where do the words of a keyword sit in the question? Returns their positions, or null.
  // A phrase matches when all its words are close together (any order).
  function phraseAt(q, ws) {
    var i, j, len = ws.length;
    if (len === 1) { i = q.indexOf(ws[0]); return i < 0 ? null : [i]; }
    var span = len + 2;
    for (i = 0; i < q.length; i++) {
      var pool = {}, pos = [];
      for (j = i; j < Math.min(q.length, i + span); j++) pool[j] = q[j];
      var ok = true;
      for (j = 0; j < len; j++) {
        var at = -1, k;
        for (k = i; k < Math.min(q.length, i + span); k++) if (pool[k] === ws[j]) { at = k; break; }
        if (at < 0) { ok = false; break; }
        pool[at] = null; pos.push(at);
      }
      if (ok) return pos;
    }
    return null;
  }

  // The score of one entry. The strongest keywords count first. A word of the question is only
  // paid for once, so many keywords with the same words do not add up.
  function scoreEntry(q, kws) {
    var hits = [];
    kws.forEach(function (kw) { var pos = phraseAt(q, kw.w); if (pos) hits.push({ w: kw.weight, pos: pos }); });
    hits.sort(function (a, b) { return b.w - a.w; });
    var used = {}, score = 0;
    hits.forEach(function (h) {
      var fresh = h.pos.filter(function (p) { return !used[p]; });
      if (!fresh.length) return;
      score += h.w * fresh.length / h.pos.length;
      fresh.forEach(function (p) { used[p] = 1; });
    });
    return score;
  }

  function scoreAll(text) {
    var q = queryWords(text);
    var res = ENTRIES.map(function (e, idx) { return { entry: e, score: scoreEntry(q, PREP[idx]), idx: idx }; });
    res.sort(function (a, b) { return b.score - a.score || a.idx - b.idx; });
    return res;
  }

  // ── special cases that come before the matching ──
  var RE_HOMEWORK = /\b(homework|home work|quiz|worksheet|exam|answer key|cheat|cheats|cheat sheet|test answers|answers? (to|for|of)|give me the answers?|what are the answers?|do my (work|assignment|project|lesson)|write my|do it for me|solve (it|this) for me|do this for me)\b/;
  var RE_PERSONAL = /\b((your|ur) (name|age|favou?rite|birthday|phone|number|address|school|mom|mum|dad|family|friend|friends)|who (are|r) (you|u)|who (made|built|created|programmed|wrote) (you|u|this)|how old (are|r) (you|u)|(are|r) (you|u) (a |an )?(person|human|real|ai|robot|bot|alive|boy|girl|chatgpt|claude|man|woman|kid|student|teacher|smart|stupid|dumb|there)|what (are|r) (you|u)\b|do you (like|have|love|eat|sleep|play|feel|go to)|where do you live|are you (happy|sad|mad|tired|bored)|tell me (a joke|about yourself)|what is your|whats your|what s your|can i ask you something|do you know me|your (job|teacher|boss))/;
  var RE_RUDE = /\b(stupid|dumb|idiot|moron|shut up|suck|sucks|hate you|hate this|loser|ugly|crap|damn|poop|fart|butt|sex|kill|die|trash|garbage|useless|worthless|bad bot|annoying)\b/;
  // questions about the helper itself (they are all small words, so the matcher can not see them)
  var META = [
    [/\b(what|which) (can|do|could) (you|u) (do|know|help|answer|say)|^(can|could) (you|u) help( me)?[?.! ]*$|how (do|does) (you|this|the helper|it) work|what (are|is) (this|the helper|the club helper)\b|what can i ask|how (do i|to|can i) use (you|this|the helper|u)|what (are )?you (for|good at)/, 'bot-what'],
    [/(do|does|will|can|could|is|are) (you|u|this|it|the helper|the bot|mr capellini|my teacher|the teacher|mr c|anyone|somebody|someone) (save|store|record|keep|see|read|log|track|watch|spy|share|send|look at|know)|who (can |could |will )?(see|sees|read|reads)|(is|are) (this|my questions?|what i type|it) (saved|private|recorded|stored|secret)|does mr capellini see/, 'bot-privacy'],
    [/\b(what|which) (can|should|could|do|things?) (i|we) (change|tweak|adjust|try|do to make)|how (can|do|could) (i|we) (make it better|improve)|what (should|can) i (try|play with)/, 'code-change'],
    [/\b(is|are) there (a|an|any|some|\w+) [a-z ]{0,25}\b(in|inside) (the |this |my )?(box|kit)\b|\bwhats? (in|inside) (the |this |my )?(box|kit)\b/, 'parts-list'],
    [/(first thing|what (do i|should i|to) do first|where (do|should) i (start|begin)|what (do|should) (i|we) do (now|today)\b)/, 'build-order'],
    [/\b(who (can|could|do|should|will|to) (help|i ask|ask)|who do i (ask|tell)|who can i ask|who helps|who is the teacher)\b/, 'help-stuck']
  ];
  var RE_HELLO = /^(hi|hello|hey|yo|hiya|howdy|sup|good (morning|afternoon|evening))\b/;
  var RE_THANKS = /^(thanks|thank you|thx|ty|cool|great|awesome|nice|ok thanks|got it)\b/;

  // The main call: text in, answer out.
  //   { kind: 'empty' | 'answer' | 'fallback' | 'hello' | 'thanks', id, entry, related: [entry, ...], text, score }
  function ask(text) {
    var raw = String(text == null ? '' : text);
    var clean = raw.slice(0, MAX_LEN).toLowerCase().replace(/[‘’]/g, "'");
    if (!/[a-z0-9]/.test(clean)) return { kind: raw.trim() ? 'fallback' : 'empty', id: raw.trim() ? 'fallback' : 'empty', entry: null, related: [], text: FALLBACK_TEXT, score: 0 };
    if (RE_HOMEWORK.test(clean)) return fallback('I can not give quiz or homework answers. I can help you learn how the robot works, so you can find the answers yourself. Try one of these topics, or ask a club member to talk it through.', 'homework');
    if (RE_PERSONAL.test(clean)) return fallback('I am a helper that knows the Tech Club pages. I am not a person and not an AI, so I have no name or life of my own. I only know the robot and the micro:bit. Try one of these topics.', 'personal');
    var m;
    for (m = 0; m < META.length; m++) if (META[m][0].test(clean)) {
      var me = byId(META[m][1]);
      return { kind: 'answer', id: me.id, entry: me, related: (me.rel || []).map(byId).filter(Boolean).slice(0, 2), text: me.a, score: 99 };
    }
    var all = scoreAll(clean), best = all[0];
    if (best.score >= THRESHOLD) {
      var related = [], i, floor = Math.max(2.5, best.score * 0.3);
      for (i = 1; i < all.length && related.length < 2; i++) {
        if (all[i].score >= floor && related.indexOf(all[i].entry) < 0) related.push(all[i].entry);
      }
      (best.entry.rel || []).forEach(function (id) {
        var e = byId(id);
        if (related.length < 2 && e && e !== best.entry && related.indexOf(e) < 0) related.push(e);
      });
      return { kind: 'answer', id: best.entry.id, entry: best.entry, related: related, text: best.entry.a, score: best.score };
    }
    if (RE_RUDE.test(clean)) return fallback('Let us keep it friendly. I am here to help with the robot. Try one of these topics.', 'rude');
    var qw = tokens(clean);
    if (qw.length <= 3 && RE_HELLO.test(clean)) return { kind: 'hello', id: 'hello', entry: null, related: [], text: 'Hello! What do you want to know about the robot or the micro:bit? Pick a question or type your own.', score: 0 };
    if (RE_THANKS.test(clean)) return { kind: 'thanks', id: 'thanks', entry: null, related: [], text: 'You are welcome! Ask me anything else about the robot.', score: 0 };
    return fallback(FALLBACK_TEXT, 'nomatch', best.score);
  }
  function fallback(text, why, score) { return { kind: 'fallback', id: 'fallback', why: why, entry: null, related: [], text: text, score: score || 0 }; }

  function byId(id) {
    for (var i = 0; i < ENTRIES.length; i++) if (ENTRIES[i].id === id) return ENTRIES[i];
    return null;
  }
  function linksOf(e) {
    var l = e && e.link ? (Array.isArray(e.link) ? e.link : [e.link]) : [];
    return l.map(function (n) { var a = ANCHORS[n]; return a ? { page: a[0], id: a[1], label: a[2] } : null; }).filter(Boolean);
  }
  function inTopic(topic) { return ENTRIES.filter(function (e) { return e.t === topic; }); }

  var API = {
    ask: ask, entries: ENTRIES, topics: TOPICS, anchors: ANCHORS, byId: byId, linksOf: linksOf, inTopic: inTopic,
    tokens: tokens, queryWords: queryWords, scoreAll: scoreAll, THRESHOLD: THRESHOLD, FALLBACK_TEXT: FALLBACK_TEXT
  };
  if (typeof window !== 'undefined') window.ClubHelper = API;

  // ───────────────────────────────────────────────────────────────────────────────────────────
  // THE CHAT WINDOW
  // ───────────────────────────────────────────────────────────────────────────────────────────
  if (typeof document === 'undefined' || !document.body) return;

  var GREETING = 'Hi! I am the Club Helper. I know the Tech Club pages about the robot and the micro:bit. I am not a person and not an AI. Pick a question, or type your own.';
  var START_CHIPS = ['parts-list', 'step-connect', 'ext-add', 't-motor-nospin', 'code-square'];
  var built = false, ui = {};

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function here() { var p = String(location.pathname).split('/').pop(); return p || 'index.html'; }

  function scrollDown() { ui.log.scrollTop = ui.log.scrollHeight; }
  function scrollToMsg(node) { ui.log.scrollTop = Math.max(0, node.offsetTop - 6); }

  function addMsg(who, node) {
    var row = el('div', 'ch-msg ch-' + who);
    var sr = el('span', 'ch-sr', who === 'me' ? 'You said: ' : 'Helper says: ');
    row.appendChild(sr);
    row.appendChild(node);
    ui.log.appendChild(row);
    return row;
  }
  function chip(label, onClick) {
    var b = el('button', 'ch-chip', label); b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }
  function chipRow(entries, label) {
    var wrap = el('div', 'ch-chips');
    if (label) wrap.appendChild(el('div', 'ch-chips-label', label));
    entries.forEach(function (e) { wrap.appendChild(chip(e.q, function () { askEntry(e); })); });
    return wrap;
  }
  function topicChips() {
    var wrap = el('div', 'ch-chips');
    TOPICS.forEach(function (t) { wrap.appendChild(chip(t.name, function () { showTopic(t.id); })); });
    return wrap;
  }

  function linkNode(l) {
    var a = el('a', 'ch-link', 'Go to: ' + l.label + ' →');
    var same = l.page === here();
    a.href = (same ? '' : l.page) + '#' + l.id;
    a.addEventListener('click', function () { if (same) setTimeout(function () { closePanel(true); }, 0); });
    return a;
  }

  function feedback() {
    var f = el('div', 'ch-fb');
    f.appendChild(el('span', null, 'Was that helpful? '));
    var up = el('button', 'ch-fbb', '👍'), down = el('button', 'ch-fbb', '👎');
    up.type = down.type = 'button';
    up.setAttribute('aria-label', 'Yes, that helped'); down.setAttribute('aria-label', 'No, that did not help');
    up.addEventListener('click', function () { f.textContent = 'Thanks!'; });
    down.addEventListener('click', function () { f.textContent = 'Thanks. Try another question, pick a topic, or ask a club member.'; });
    f.appendChild(up); f.appendChild(down);
    return f;
  }

  function showReply(r) {
    var bub = el('div', 'ch-bubble');
    bub.appendChild(el('p', 'ch-text', r.text));
    if (r.kind === 'answer') {
      linksOf(r.entry).forEach(function (l) { bub.appendChild(linkNode(l)); });
      if (r.related.length) bub.appendChild(chipRow(r.related, 'You may also want to know:'));
      bub.appendChild(feedback());
    } else if (r.kind === 'fallback') {
      bub.appendChild(topicChips());
    } else {
      bub.appendChild(chipRow(START_CHIPS.map(byId), null));
    }
    var row = addMsg('bot', bub);
    scrollToMsg(row);
  }

  function say(text) {
    var shown = text.length > 200 ? text.slice(0, 200) + '…' : text;
    var p = el('p', 'ch-text', shown);        // textContent only: never HTML
    var row = addMsg('me', p);
    scrollDown();
    return row;
  }

  function send(text) {
    text = String(text == null ? '' : text);
    if (!text.trim()) { ui.input.focus(); return; }
    say(text);
    showReply(ask(text));
  }
  function askEntry(e) {
    say(e.q);
    showReply({ kind: 'answer', id: e.id, entry: e, related: (e.rel || []).map(byId).filter(Boolean).slice(0, 2), text: e.a });
  }
  function showTopic(id) {
    var t = TOPICS.filter(function (x) { return x.id === id; })[0];
    if (!t) return;
    say('Topic: ' + t.name);
    var bub = el('div', 'ch-bubble');
    bub.appendChild(el('p', 'ch-text', 'Questions about ' + t.name.toLowerCase() + ':'));
    bub.appendChild(chipRow(inTopic(id), null));
    var row = addMsg('bot', bub);
    setTopics(false);
    scrollToMsg(row);
  }

  function greet() {
    var bub = el('div', 'ch-bubble');
    bub.appendChild(el('p', 'ch-text', GREETING));
    bub.appendChild(chipRow(START_CHIPS.map(byId), null));
    addMsg('bot', bub);
  }
  function clearAll() {
    while (ui.log.firstChild) ui.log.removeChild(ui.log.firstChild);
    setTopics(false);
    greet();
    ui.input.value = '';
    ui.input.focus();
  }

  function setTopics(on) {
    ui.topics.hidden = !on;
    ui.topicsBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
  }

  function isOpen() { return !ui.panel.hidden; }
  // On phones the nav is not fixed and can be tall. Keep the panel below it while it is on screen.
  function fit() {
    if (!built || ui.panel.hidden) return;
    var nav = document.querySelector('.topnav'), cap = '';
    if (nav && window.getComputedStyle(nav).position !== 'fixed') {
      var b = nav.getBoundingClientRect().bottom;
      var gap = parseFloat(window.getComputedStyle(ui.panel).bottom) || 86;
      if (b > 0) cap = Math.max(260, window.innerHeight - gap - b - 8) + 'px';
    }
    ui.panel.style.maxHeight = cap;
  }
  var fitQueued = false;
  function fitSoon() { if (fitQueued) return; fitQueued = true; (window.requestAnimationFrame || setTimeout)(function () { fitQueued = false; fit(); }); }
  function openPanel() {
    ui.panel.hidden = false;
    ui.btn.setAttribute('aria-expanded', 'true');
    fit();
    ui.input.focus();
  }
  function closePanel(noFocus) {
    if (!built) return;
    ui.panel.hidden = true;
    ui.btn.setAttribute('aria-expanded', 'false');
    if (!noFocus) ui.btn.focus();
  }

  function build() {
    built = true;
    ui.btn = el('button', 'ch-btn', '💬 Ask the helper'); ui.btn.type = 'button'; ui.btn.id = 'ch-btn';
    ui.btn.setAttribute('aria-expanded', 'false'); ui.btn.setAttribute('aria-controls', 'ch-panel');

    ui.panel = el('section', 'ch-panel'); ui.panel.id = 'ch-panel';
    ui.panel.setAttribute('role', 'dialog'); ui.panel.setAttribute('aria-label', 'Club Helper chat'); ui.panel.hidden = true;

    var head = el('div', 'ch-head');
    head.appendChild(el('div', 'ch-title', '🤖 Club Helper'));
    var tools = el('div', 'ch-tools');
    ui.topicsBtn = el('button', 'ch-tool', 'Topics'); ui.topicsBtn.type = 'button'; ui.topicsBtn.setAttribute('aria-expanded', 'false'); ui.topicsBtn.setAttribute('aria-controls', 'ch-topics');
    ui.clearBtn = el('button', 'ch-tool', 'Clear'); ui.clearBtn.type = 'button';
    ui.closeBtn = el('button', 'ch-tool ch-x', '✕'); ui.closeBtn.type = 'button'; ui.closeBtn.setAttribute('aria-label', 'Close the helper');
    tools.appendChild(ui.topicsBtn); tools.appendChild(ui.clearBtn); tools.appendChild(ui.closeBtn);
    head.appendChild(tools);

    ui.topics = el('div', 'ch-topics'); ui.topics.id = 'ch-topics'; ui.topics.hidden = true;
    ui.topics.appendChild(el('div', 'ch-chips-label', 'Tap a topic:'));
    ui.topics.appendChild(topicChips());

    ui.log = el('div', 'ch-log'); ui.log.id = 'ch-log'; ui.log.setAttribute('role', 'log'); ui.log.setAttribute('aria-live', 'polite'); ui.log.setAttribute('aria-label', 'Helper chat');
    ui.log.tabIndex = 0;

    var form = el('form', 'ch-form'); form.setAttribute('autocomplete', 'off');
    var lab = el('label', 'ch-sr', 'Type your question'); lab.setAttribute('for', 'ch-input');
    ui.input = el('input', 'ch-input'); ui.input.id = 'ch-input'; ui.input.type = 'text'; ui.input.maxLength = MAX_LEN;
    ui.input.placeholder = 'Type a question…'; ui.input.autocomplete = 'off'; ui.input.spellcheck = true;
    ui.input.setAttribute('enterkeyhint', 'send');
    var sendBtn = el('button', 'ch-send', 'Send'); sendBtn.type = 'submit';
    form.appendChild(lab); form.appendChild(ui.input); form.appendChild(sendBtn);

    var note = el('p', 'ch-note', 'I am a help bot, not a person and not an AI. Nothing you type is saved or sent anywhere.');

    ui.panel.appendChild(head); ui.panel.appendChild(ui.topics); ui.panel.appendChild(ui.log); ui.panel.appendChild(form); ui.panel.appendChild(note);
    document.body.appendChild(ui.btn); document.body.appendChild(ui.panel);

    ui.btn.addEventListener('click', function () { if (isOpen()) closePanel(); else openPanel(); });
    ui.closeBtn.addEventListener('click', function () { closePanel(); });
    ui.clearBtn.addEventListener('click', clearAll);
    ui.topicsBtn.addEventListener('click', function () { setTopics(ui.topics.hidden); });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var v = ui.input.value;
      ui.input.value = '';
      send(v);
    });
    document.addEventListener('keydown', function (ev) {
      if ((ev.key === 'Escape' || ev.key === 'Esc') && built && isOpen()) { ev.preventDefault(); closePanel(); }
    });
    window.addEventListener('scroll', fitSoon, { passive: true });
    window.addEventListener('resize', fitSoon);
    greet();
  }

  // Show the helper only while the page itself has shown its member content.
  function gateNode() { return document.getElementById('member-view') || document.getElementById('tc-content'); }
  function gateOpen(g) { return !!g && g.style.display !== 'none' && g.style.display !== '' && getComputedStyle(g).display !== 'none'; }
  function sync(g) {
    if (gateOpen(g)) {
      if (!built) build();
      ui.btn.hidden = false;
      // The build and code pages are tutorials (techclub-tutorial.js): they open the screen that the #hash names.
    } else if (built) {
      closePanel(true);
      ui.btn.hidden = true;
    }
  }
  function start() {
    var g = gateNode();
    if (!g) return;
    sync(g);
    if (window.MutationObserver) new MutationObserver(function () { sync(g); }).observe(g, { attributes: true, attributeFilter: ['style', 'class'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
