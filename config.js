/* ==========================================================================
   KUMARAN PHYSIOTHERAPY: settings you are likely to change.
   Everything else is plain text in index.html.
   ========================================================================== */
window.KUMARAN = {
  // WhatsApp number that receives booking requests (country code first, digits only)
  whatsapp: '919677863367',

  // Opening hours shown by the "open now" badge, 24-hour clock, India time.
  hours: { open: '09:00', close: '21:30' },

  /* Doctors shown in the first screen. The first one in the list shows first.
     - To add a real photo: put the file in assets/img/ and set
       photo: 'assets/img/dr-saranya.webp' and stockPhoto: false
     - To remove a doctor: delete the whole { ... } block here, and the matching
       block in the "Your physiotherapists" section of index.html.            */
  doctors: [
    {
      name: 'Dr. M. Tamilarasu',
      short: 'Dr. Tamilarasu',
      role: 'Consultant physiotherapist',
      photo: 'assets/img/shoulder.webp',
      stockPhoto: true,
      position: '45% 50%',
      facts: [
        ['Qualification', 'MPT (Sports)'],
        ['Member', 'Indian Association of Physiotherapists'],
        ['Focus', 'Sports injuries'],
      ],
    },
    {
      name: 'Dr. N. Saranya',
      short: 'Dr. Saranya',
      role: 'Physiotherapist',
      photo: 'assets/img/hands-spine.webp',
      stockPhoto: true,
      position: '40% 45%',
      facts: [
        ['Qualification', 'BPT'],
        ['Experience', 'Around 12 years'],
        ['Known for', 'Gentle care, clear explanations'],
      ],
    },
  ],
};
