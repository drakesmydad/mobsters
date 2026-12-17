const wrap = (body: string) =>
  `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export const icon = {
  knife: wrap('<path d="M14 4l6 6-8.5 8.5a3 3 0 0 1-4.2 0L6 17"/><path d="M5 19l2 2"/><path d="M14 4l-3 3"/>'),
  gun: wrap('<path d="M3 10h11l2 2h3v3h-4l-1 2H9"/><path d="M7 10V7h4"/><path d="M8 17v2M12 17v2"/>'),
  shield: wrap('<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"/><path d="M9 12l2 2 4-4"/>'),
  car: wrap('<path d="M4 15v2M20 15v2"/><path d="M3 15h18v-3l-2.2-4.2A2 2 0 0 0 17 6.5H7a2 2 0 0 0-1.8 1.3L3 12v3z"/><circle cx="7.5" cy="15.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="16.5" cy="15.5" r="1.2" fill="currentColor" stroke="none"/>'),
  building: wrap('<path d="M4 20h16M6 20V6l6-2 6 2v14"/><path d="M9 10h2M13 10h2M9 14h2M13 14h2"/>'),
  crew: wrap('<circle cx="9" cy="9" r="2.2"/><circle cx="16" cy="10" r="1.8"/><path d="M4.5 18c.6-2.4 2.4-3.6 4.5-3.6s3.9 1.2 4.5 3.6"/><path d="M13 18c.3-1.6 1.4-2.6 3-2.6 1.4 0 2.5.8 3 2.2"/>'),
  hospital: wrap('<path d="M4 20V8l8-4 8 4v12"/><path d="M12 9v8M8 13h8"/>'),
  bank: wrap('<path d="M3 10l9-6 9 6"/><path d="M5 10v7M10 10v7M14 10v7M19 10v7"/><path d="M3 20h18"/>'),
  target: wrap('<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'),
  list: wrap('<path d="M9 7h11M9 12h11M9 17h11"/><path d="M4 7h.01M4 12h.01M4 17h.01"/>'),
  gear: wrap('<circle cx="12" cy="12" r="3"/><path d="M12 3v2.2M12 18.8V21M4.9 6.5l1.6 1.6M17.5 15.9l1.6 1.6M3 12h2.2M18.8 12H21M4.9 17.5l1.6-1.6M17.5 8.1l1.6-1.6"/>'),
  cash: wrap('<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.4"/><path d="M6 9.5h.01M18 14.5h.01"/>'),
  heart: wrap('<path d="M12 19s-7-4.2-7-8.2A3.6 3.6 0 0 1 12 8a3.6 3.6 0 0 1 7 2.8C19 14.8 12 19 12 19z" fill="currentColor" stroke="none"/>'),
  energy: wrap('<path d="M13 2L4 14h7l-1 8 10-13h-7l0-7z" fill="currentColor" stroke="none"/>'),
  stamina: wrap('<path d="M6 16c2-6 4-8 6-12 2 4 4 6 6 12-2 3-4 4-6 4s-4-1-6-4z" fill="currentColor" stroke="none"/>'),
};
