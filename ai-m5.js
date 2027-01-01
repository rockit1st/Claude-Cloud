// AI Basics — Module 5: using AI safely and honestly
(function () {
  'use strict';
  const C = CodeUI, Q = C.q;
  SailLab.register({
    id: 'useitwell', num: 5, title: 'Use AI the Right Way', icon: '🛡️', minutes: 10, closed: window.AI_LOCKED === true,
    blurb: 'Stay safe, be honest and keep your own brain in charge.',
    steps: [
      { title: 'Keep private things private', challenge: 'Sort the 8 cards: okay to type, or keep private?', todo: ['Tap a card.', 'Could it tell a stranger who or where you are? Keep it private.'],
        html: '<p>What you type into an AI may be <strong>saved</strong>. Other people may see it. So never type anything private.</p>',
        render: function (el, api) {
          C.first(api, el, 'private information', 'facts that tell who you are, where you are or how to get into your accounts.');
          MfgUI.sort(el, api, { bins: [{ id: 'p', label: 'Keep private', icon: '🔒' }, { id: 'o', label: 'Okay to type', icon: '👍' }], cards: [
            { text: 'Your full name', icon: '📛', bin: 'p', why: 'Your full name tells people who you are.' },
            { text: 'Your home address', icon: '🏠', bin: 'p', why: 'Your address tells people where you are.' },
            { text: 'Your password', icon: '🔑', bin: 'p', why: 'Never share a password with anyone but your parent or guardian.' },
            { text: 'A photo of your friend', icon: '📸', bin: 'p', why: 'It is your friend’s face. You should not share it.' },
            { text: 'A question about volcanoes', icon: '🌋', bin: 'o', why: 'It says nothing about who you are.' },
            { text: 'A made-up story idea', icon: '🐉', bin: 'o', why: 'It is made up, so it is not private.' },
            { text: 'A math word you don’t know', icon: '➗', bin: 'o', why: 'It says nothing about who you are.' },
            { text: 'Ideas for a board game', icon: '🎲', bin: 'o', why: 'It says nothing about who you are.' }], doneText: 'You know what to keep private!' });
        } },
      { title: 'Ask before you use it', job: 'Learn the 2 rules that always come first.',
        html: '<ol><li><strong>Follow your teacher’s rules.</strong> Some work is AI-free, so you can build your own skills. If you are not sure, ask.</li><li><strong>Check the age rule.</strong> Many AI tools are made only for people 13 and older. Ask a parent or teacher before you sign up for anything.</li></ol><p>A tool being on the internet does not mean it is meant for you yet.</p>' },
      { title: 'Helping or cheating?', challenge: 'Your teacher said you may use AI for ideas. Sort the 6 cards.', todo: ['Tap a card.', 'Who did the thinking? You, or the AI?'],
        html: '<p>AI should help you <strong>learn</strong>. If it does the learning for you, you are the one who misses out.</p>',
        render: function (el, api) {
          MfgUI.sort(el, api, { bins: [{ id: 'y', label: 'Honest help', icon: '🤝' }, { id: 'n', label: 'Not honest', icon: '🚫' }], cards: [
            { text: 'Ask for 5 project ideas, then pick one', icon: '💡', bin: 'y', why: 'Your teacher said ideas are okay, and you still choose.' },
            { text: 'Ask it to explain a word a new way', icon: '📖', bin: 'y', why: 'It helps you understand.' },
            { text: 'Tell your teacher how you used AI', icon: '🗨️', bin: 'y', why: 'Being open about it is honest.' },
            { text: 'Turn in an AI essay as your own', icon: '📄', bin: 'n', why: 'The AI wrote it, not you.' },
            { text: 'Have it do your quiz', icon: '📝', bin: 'n', why: 'A quiz shows what you know, not what AI knows.' },
            { text: 'Hide that you used it', icon: '🙈', bin: 'n', why: 'Hiding it is not honest. Just say how it helped.' }], doneText: 'Your brain stays in charge!' });
        } },
      { title: 'Be kind, and think about fakes', job: 'Read the 4 promises. Can you keep them?',
        html: '<p>AI can make pictures, voices and videos that look real but are <strong>fake</strong>. So stop and check before you believe or share something surprising.</p><p>Never use AI to make a fake picture or voice of a real person. It can really hurt them. If someone does it to you, <strong>tell an adult you trust</strong>. It is not your fault.</p><p><strong>My AI promises</strong></p><ul><li>🔒 I keep private things private.</li><li>🔎 I check facts before I trust them.</li><li>🗨️ I am honest about when I use AI.</li><li>💛 I never use AI to hurt or trick someone.</li></ul>' }
    ],
    quiz: [
      Q(0, 'Which one should you NEVER type into an AI?', 'Your home address', ['A question about sharks', 'An idea for a game', 'A word you don’t know'], 'Your address is private. It tells people where you live.', 'Which one tells where you are?'),
      Q(0, 'Why should you keep private things out of AI?', 'What you type may be saved and seen', ['It makes the AI sad', 'It makes the answer shorter', 'AI cannot read names'], 'What you type may be saved, and other people may see it.', 'Read the top of the first step.'),
      Q(0, 'Is it okay to put a photo of your friend into an AI tool?', 'No, it is your friend’s private picture', ['Yes, if it is a funny photo', 'Yes, if you are fast', 'Yes, friends share everything'], 'Your friend’s face is private. It is not yours to share.', 'Whose face is it?'),
      Q(1, 'You are not sure if you may use AI on an assignment. What should you do?', 'Ask your teacher', ['Use it and say nothing', 'Ask the AI', 'Skip the assignment'], 'Your teacher’s rules come first. When you are not sure, ask.', 'Look at rule 1.'),
      Q(1, 'Many AI tools have an age rule. What is it?', 'They are for people 13 and older', ['They are for kids under 5', 'They are for teachers only', 'There are no age rules'], 'Many AI tools are made only for people 13 and older. Ask an adult first.', 'Look at rule 2.'),
      Q(1, 'Why might a teacher make some work AI-free?', 'So you build your own skills', ['So the work takes longer', 'So the computer can rest', 'Because AI is always wrong'], 'You need practice to get better at reading, writing and solving problems.', 'Who needs the practice?'),
      Q(2, 'Your teacher allows AI for ideas. Which one is honest?', 'Getting ideas, then doing the work yourself', ['Turning in what the AI wrote', 'Hiding that you used AI', 'Having AI take your quiz'], 'You did the thinking and the work. AI only helped with ideas.', 'Who did the work?'),
      Q(2, 'AI helped you with a project. What should you do?', 'Tell your teacher how it helped', ['Keep it a secret', 'Say a friend did it', 'Erase the project'], 'Being open about how you used AI is honest.', 'What does an honest person do?'),
      Q(3, 'You see a surprising video of a famous person. What should you do first?', 'Stop and check if it is real', ['Share it with everyone', 'Believe it, because it is a video', 'Make a fake one too'], 'AI can make fake videos that look real, so check before you share.', 'Can a video be fake?'),
      Q(3, 'Someone makes a fake AI picture of you. What should you do?', 'Tell an adult you trust', ['Make a fake one of them', 'Keep it a secret', 'Think it is your fault'], 'Tell an adult you trust. It is not your fault, and they can help.', 'You do not have to fix it alone.')
    ]
  });
})();
