// One hand-drawn line set: 24 px grid, 1.4 stroke, round ends.
const P = {
  home: '<path d="M4 11 12 4l8 7v8.5a.5.5 0 0 1-.5.5H15v-6H9v6H4.5a.5.5 0 0 1-.5-.5z"/>',
  study: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5V20"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  habits: '<path d="M12 20.5V10M12 14c-4 0-6.5-2-6.5-6 4 0 6.5 2 6.5 6zM12 11c0-4 2-6.5 6.5-7 .3 4.5-2.2 7-6.5 7z"/>',
  spiritual: '<path d="M4 20.5V13c0-1 .7-1.7 1.5-2 1.5-3 3.5-5 6.5-6.5 3 1.5 5 3.5 6.5 6.5.8.3 1.5 1 1.5 2v7.5zM12 4.5V2.5M9.5 20.5V17a2.5 2.5 0 0 1 5 0v3.5M5.5 11h13"/>',
  health: '<path d="M12 3.5c3.5 4 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 2-6 5.5-10zM9.5 14a2.6 2.6 0 0 0 2.3 2.6"/>',
  finance: '<path d="M4 7.5A2 2 0 0 1 6 5.5h11.5v3M4 7.5v10a2 2 0 0 0 2 2h14v-11H5a1 1 0 0 1-1-1zM20 12h-4a2 2 0 0 0 0 4h4"/>',
  review: '<path d="M6 3.5h9l3.5 3.5v13.5H6zM14.5 3.5V7.5h4M9 12h6.5M9 15.5h4.5"/>',
  library: '<path d="M12 7c-2.200-1.700-5.300-2.300-9-2v12.500c3.700-.3 6.800.3 9 2 2.200-1.700 5.300-2.300 9-2V5c-3.700-.3-6.800.3-9 2zM12 7v12.500M5.800 8.500c1.400 0 2.600.2 3.700.6M5.800 11.500c1.400 0 2.600.2 3.700.6M15.500 5.300v7l1.500-1.200 1.500 1.200V5"/>', search: '<circle cx="11" cy="11" r="6"/><path d="m15.500 15.500 4.500 4.500"/>', upload: '<path d="M12 15V4.500M8 8l4-3.500L16 8M5 14.500V19h14v-4.500"/>', download: '<path d="M12 4.500V15M8 11.500l4 3.500 4-3.500M5 14.500V19h14v-4.500"/>', quote: '<path d="M10 7.500c-3 .8-4.500 2.800-4.500 6V17H10v-4.500H7.500M18.500 7.500c-3 .8-4.500 2.800-4.500 6V17h4.500v-4.500H16"/>', question: '<circle cx="12" cy="12" r="8"/><path d="M9.700 10a2.300 2.300 0 1 1 3.500 2c-.8.500-1.200 1-1.200 1.800M12 16.300v.1"/>', open: '<path d="M12 6.500C10 5 7 4.500 3.500 5v13.500c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500zM12 6.500V20"/>', out: '<path d="M13.500 5H19v5.500M19 5l-8 8M10 6H5v13h13v-5"/>', aa: '<path d="M3 18 7.500 6 12 18M4.500 14h6M14 18l3-8 3 8M15 15.500h4"/>', minus: '<path d="M5 12h14"/>', full: '<path d="M4.500 9V4.500H9M15 4.500h4.500V9M19.500 15v4.500H15M9 19.500H4.500V15"/>',
  cinema: '<path d="M4 10.500h16V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 10.500 3.300 7.200 18.900 4l.700 3.300zM7.700 6.300l1.900 3M12.500 5.300l1.900 3M10.500 13l4 2.300-4 2.300z"/>', ticket: '<path d="M3.500 7h17v3a2 2 0 0 0 0 4v3h-17v-3a2 2 0 0 0 0-4zM14.500 7v1.500M14.500 11v2M14.500 15.500V17"/>', heart: '<path d="M12 19.500C6.500 15.500 4 12.700 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500c0 3.200-2.500 6-8 10z"/>', dice: '<rect x="4.500" y="4.500" width="15" height="15" rx="3"/><path d="M9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01" stroke-width="2.200"/>',
  wishlist: '<path d="M5.500 8.500h13l1 12h-15zM9 11V7a3 3 0 0 1 6 0v4"/><path d="M12 18c-2-1.400-3-2.300-3-3.400a1.500 1.500 0 0 1 3-.5 1.500 1.500 0 0 1 3 .5c0 1.100-1 2-3 3.400z"/>', groceries: '<path d="M3.500 10.500h17l-2 9.500h-13zM7.500 10.500 11 4M16.500 10.500 13 4M9 14v3M12 14v3M15 14v3"/>', link: '<path d="M10 14a3.500 3.500 0 0 0 5 0l3.500-3.500a3.500 3.500 0 0 0-5-5L12.500 6.500M14 10a3.500 3.500 0 0 0-5 0l-3.500 3.500a3.500 3.500 0 0 0 5 5l1-1"/>', paste: '<path d="M8.500 5.500H6v15h12v-15h-2.500M9 4h6v3.500H9zM9 12h6M9 15.500h4"/>', share: '<circle cx="6.500" cy="12" r="2.200"/><circle cx="17" cy="6.500" r="2.200"/><circle cx="17" cy="17.500" r="2.200"/><path d="m8.500 11 6.500-3.500M8.500 13l6.500 3.500"/>',
  play: '<path d="M8 5.500v13l10.500-6.500z"/>', pause: '<path d="M8.500 6v12M15.500 6v12"/>', prev: '<path d="M18 6v12l-9-6zM6 6v12"/>', next: '<path d="M6 6v12l9-6zM18 6v12"/>',
  back15: '<path d="M5.500 8.500A8 8 0 1 1 4 13M5 4.500v4.200h4.200"/><path d="M9.800 11v5M13 15.300c.9.900 3 .7 3-.9 0-1.500-1.700-1.900-2.800-1.200l.2-2.200h2.300" stroke-width="1.100"/>', fwd30: '<path d="M18.500 8.500A8 8 0 1 0 20 13M19 4.500v4.200h-4.200"/><path d="M8.300 11.600c.8-.9 2.700-.6 2.700.7 0 .8-.6 1.200-1.400 1.200.9 0 1.600.4 1.600 1.300 0 1.500-2.200 1.700-3 .7M14.600 11c-2.200 0-2.200 5 0 5s2.200-5 0-5z" stroke-width="1.100"/>',
  listen: '<path d="M4.500 15v-3a7.500 7.500 0 0 1 15 0v3M4.500 14.500h2A1.500 1.500 0 0 1 8 16v2.500A1.500 1.500 0 0 1 6.500 20 2 2 0 0 1 4.500 18zM19.500 14.500h-2A1.500 1.500 0 0 0 16 16v2.500a1.500 1.500 0 0 0 1.500 1.500 2 2 0 0 0 2-2z"/>',
  up: '<path d="M12 19V5.500M6.500 11 12 5.500l5.500 5.500"/>',
  settings: '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h7M15 17h5"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="13" cy="17" r="2"/>',
  modes: '<path d="M12 4a8 8 0 1 0 0 16c1.300 0 1.900-.8 1.900-1.700 0-1.300-1.100-1.600-1.100-2.700 0-.9.700-1.500 1.700-1.500H17a3 3 0 0 0 3-3C20 7 16.500 4 12 4z"/><circle cx="8" cy="11.500" r="1"/><circle cx="10.500" cy="7.800" r="1"/><circle cx="15" cy="8.300" r="1"/>',
  more: '<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>',
  fajr: '<path d="M3 17.5h18M6.5 21h11M7 17.5a5 5 0 0 1 10 0"/><path d="M12 9.5V7M5.6 12.2 4 10.8M18.4 12.2l1.6-1.4"/><path d="m17.5 3 .6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"/>',
  dhuhr: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7"/>',
  asr: '<circle cx="8" cy="8" r="3.5"/><path d="M8 1.8v1.2M1.8 8H3M3.6 3.6l.9.9M12.4 3.6l-.9.9M3.6 12.4l.9-.9M15 19.5V11h3v8.5M2.5 19.5h19M18 19.5l3.5-3.5"/>',
  maghrib: '<path d="M2.5 15h19M7 15a5 5 0 0 1 10 0M5 18h14M8.5 21h7M12 3.5v4M12 7.5l-1.6-1.6M12 7.5l1.6-1.6"/>',
  isha: '<path d="M18.5 14.5A7.5 7.5 0 1 1 10 4.5a6 6 0 0 0 8.5 10z"/><path d="m17 4 .7 1.8 1.8.7-1.8.7L17 9l-.7-1.8-1.8-.7 1.8-.7z"/>',
  wave: '<path d="M2.5 9.500c2.400-2.700 4.700-2.700 6.300 0s3.900 2.700 6.300 0 4.300-2.700 6.400 0M2.500 15.500c2.400-2.700 4.700-2.700 6.300 0s3.900 2.700 6.300 0 4.300-2.700 6.400 0"/>',
  rain: '<path d="M7 13.500a4 4 0 0 1 .4-8 5 5 0 0 1 9.400 1.500 3.300 3.300 0 0 1 .2 6.500zM8.500 16.500l-1 3M12.500 16.500l-1 3M16.500 16.500l-1 3"/>',
  flame: '<path d="M12 21c-3.600 0-6-2.300-6-5.500 0-4 4-5.500 4.500-11.500 3.500 2 4 5 3.500 7.500 1-.4 1.700-1.200 2-2.200 1.300 1.700 2 3.700 2 6 0 3.400-2.400 5.700-6 5.700zM12 21c-1.700 0-2.700-1.100-2.700-2.600 0-1.700 1.500-2.400 2.200-4.400 1.800 1.200 3.200 2.600 3.200 4.400 0 1.500-1 2.600-2.700 2.600z"/>',
  noise: '<path d="M4 10v4M7.200 7.500v9M10.400 10v4M13.600 5v14M16.800 8.500v7M20 10.500v3"/>',
  quran: '<path d="M12 5.5C10 4 7 3.7 4 4v10.5c3-.3 6 0 8 1.5 2-1.5 5-1.8 8-1.5V4c-3-.3-6 0-8 1.5zM12 5.5V16M6 21l6-4 6 4"/>',
  mesbaha: '<circle cx="12" cy="3.6" r="1.4"/><circle cx="16.6" cy="5.4" r="1.4"/><circle cx="18.6" cy="9.8" r="1.4"/><circle cx="16.6" cy="14.2" r="1.4"/><circle cx="7.4" cy="14.2" r="1.4"/><circle cx="5.4" cy="9.8" r="1.4"/><circle cx="7.4" cy="5.4" r="1.4"/><circle cx="12" cy="16" r="1.4"/><path d="M12 17.4V19M10.4 22l1.6-3 1.6 3"/>',
  sabah: '<circle cx="12" cy="11" r="3"/><path d="M12 5.5V4M6.5 11H5M19 11h-1.5M8.1 7.1 7 6M15.9 7.1 17 6"/><circle cx="6" cy="15.5" r="1.1"/><circle cx="8.7" cy="18.3" r="1.1"/><circle cx="12" cy="19.5" r="1.1"/><circle cx="15.3" cy="18.3" r="1.1"/><circle cx="18" cy="15.5" r="1.1"/>',
  masaa: '<path d="M15.5 11.5A5 5 0 1 1 10.5 4a4 4 0 0 0 5 7.5z"/><circle cx="5" cy="15.5" r="1.1"/><circle cx="8" cy="18.5" r="1.1"/><circle cx="12" cy="19.7" r="1.1"/><circle cx="16" cy="18.5" r="1.1"/><circle cx="19" cy="15.5" r="1.1"/>',
  cleanser: '<path d="M7.5 10h9v9a1.5 1.5 0 0 1-1.5 1.5H9A1.5 1.5 0 0 1 7.5 19zM10 10V7.5h4V10M12 7.5V4.5M12 4.5H8.5c-1 0-1.5.5-1.5 1.5M10 14.5h4"/>',
  serum: '<path d="M8 12h8v7a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 19zM9.5 12V9.5h5V12M10.7 9.5V5.2a1.3 1.3 0 0 1 2.6 0v4.3M12 14.5c1 1.2 1.3 1.7 1.3 2.3a1.3 1.3 0 0 1-2.6 0c0-.6.3-1.1 1.3-2.3z"/>',
  moisturizer: '<path d="M4.5 11.5h15V18a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2zM5.5 8h13v3.5h-13zM9 8c.5-2 2-1.5 2.5-3 .4 1.5 2.5 1 2.5 3M8.5 15.5h7"/>',
  sunscreen: '<path d="M6 4h7l-.7 13H6.7zM7.2 17h4.6v3.5H7.2z"/><circle cx="17.5" cy="9.5" r="1.8"/><path d="M17.5 5.7v-1M17.5 14.3v-1M21.3 9.5h1M20.2 6.8l.7-.7M20.2 12.2l.7.7"/>',
  exfoliant: '<path d="M5 13h14v5.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM4.5 13C6 9.5 8.5 9 10 10.5c1-2.5 4-2.5 5 0 1.7-1 3.7 0 4.5 2.5"/><path d="M8 5.5h.01M12 4h.01M16 5.5h.01M10 7.5h.01M14 7.5h.01"/>',
  care: '<path d="M12 20c-5-1-8-4-8-9 3 0 5 1 6 2.5C10 10 10.5 7 12 4.5c1.5 2.5 2 5.5 2 9C15 12 17 11 20 11c0 5-3 8-8 9z"/>',
  note: '<path d="M9.500 17.500V6l9-2v11.300"/><circle cx="7" cy="17.500" r="2.500"/><circle cx="16" cy="15.300" r="2.500"/>', voice: '<path d="M4 9.800v4.400h3.200L11.500 18V6L7.200 9.800zM15 9.200c1.500 1.600 1.500 4 0 5.600M17.600 6.600c3 3 3 7.800 0 10.800"/>',
  eye: '<path d="M2.500 12c2.700-4.200 5.900-6.300 9.500-6.300s6.800 2.100 9.500 6.300c-2.700 4.200-5.900 6.300-9.500 6.300S5.200 16.200 2.500 12z"/><circle cx="12" cy="12" r="2.700"/>',
  dance: '<circle cx="13.500" cy="4.300" r="1.700"/><path d="M5 5.500l5 3.500h4.500l4-4M12.500 9 12 13.500l4 2.500-.5 5M12 13.500 9.500 17 5 18.500"/>',
  walk: '<circle cx="13" cy="4.5" r="1.7"/><path d="M8 11.5 10.5 8.5l3 .3 1.5 3 2.5 1.2M11.5 8.7 11 14l3 2.5 1 4.5M11 14l-1.5 3.5L7 21"/>',
  glass: '<path d="M6 4h12l-1.5 16.5h-9zM6.7 11c2-1.2 3.5 1.2 5.3 0s3.3 1.2 5.3 0"/>',
  sleep: '<path d="M3 18.5V7M3 15h18v3.5M21 15v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11.5" r="1.8"/>', 
  timer: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9.5 2.8h5M12 2.8v2.7"/>',
  vision: '<path d="M4 20V9.500a4 4 0 0 1 8 0V20zM15 4.500h4.500a.5.5 0 0 1 .5.5v6.500h-5.500V5a.5.5 0 0 1 .5-.5zM14.500 15H20v4.500a.5.5 0 0 1-.5.5h-5z"/>', image: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.500"/><path d="m5 17.500 4.500-4 3 2.500 3.500-4 4 4.500"/>', move: '<path d="M12 4v16M4 12h16M9.500 6.500 12 4l2.500 2.500M9.500 17.500 12 20l2.500-2.500M6.500 9.500 4 12l2.500 2.500M17.500 9.500 20 12l-2.500 2.500"/>', copy: '<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M5.500 15.500h-1V6a1.500 1.500 0 0 1 1.500-1.500h9.500v1"/>', front: '<rect x="4.500" y="4.500" width="11" height="11" rx="1.500" fill="currentColor" fill-opacity=".25"/><path d="M18.500 9.500h1v10h-10v-1"/>', back: '<path d="M15.500 8V4.500h-11v11H8"/><rect x="8.500" y="8.500" width="11" height="11" rx="1.500" stroke-dasharray="2 2"/>',
  leaf: '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14zM5 19 14 10"/>',
  cake: '<path d="M4.5 20h15v-7a1.5 1.5 0 0 0-1.5-1.500H6A1.5 1.5 0 0 0 4.5 13zM4.5 15.500c1.5 1.3 2.5 1.3 3.8 0 1.2 1.3 2.5 1.3 3.7 0 1.2 1.3 2.5 1.3 3.7 0 1.3 1.3 2.3 1.3 3.8 0M12 11.500V8M12 5.800c-1-.9-.7-1.9 0-3 .7 1.1 1 2.1 0 3z"/>',
  rings: '<circle cx="9" cy="14" r="5.2"/><circle cx="15" cy="14" r="5.2"/><path d="m10.5 5 1.5-1.800L13.5 5 12 7z"/>',
  case: '<rect x="4" y="8" width="16" height="11.5" rx="1.8"/><path d="M9 8V5.500h6V8M4 13h16M12 12v2.2"/>',
  cross: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/>',
  cap: '<path d="M12 5 2.5 9.5 12 14l9.5-4.500zM6.5 11.500V16c1.5 1.4 3.3 2 5.5 2s4-.6 5.5-2v-4.500M21.5 9.500V15"/>',
  plane: '<path d="M20.5 4.5 3.5 11l6 2.8 2.8 6.200zM9.5 13.800l5-4.3"/>',
  cycle: '<path d="M19 14.5A8 8 0 1 1 10.5 4.5a6.5 6.5 0 0 0 8.5 10zM17.5 3.5c1.8 1.6 1.8 3.6 0 5.5-1.8-1.9-1.8-3.9 0-5.5z"/>',
  bookmark: '<path d="M7 4h10v16.500l-5-4-5 4z"/>',
  cup: '<path d="M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 9.5h1.5a2.5 2.5 0 0 1 0 5H16M4 21.5h13M9 5.500c-.8-1 .8-1.5 0-2.500M12.5 5.500c-.8-1 .8-1.5 0-2.5"/>', tumbler: '<path d="M6.5 4h11L16 20.500H8zM7.3 11.500h9.4"/>', bottle: '<path d="M10 2.500h4v3.500c0 1.5 2.5 2.5 2.5 5.500v8a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2v-8c0-3 2.5-4 2.5-5.500zM7.5 13h9"/>', drop: '<path d="M12 4C8 9.5 6 12 6 15a6 6 0 0 0 12 0c0-3-2-5.5-6-11z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', undo: '<path d="M9 5 4.5 9.5 9 14M4.5 9.5H15a4.5 4.5 0 0 1 0 9h-3"/>',
  left: '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>', right: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>', flag: '<path d="M6 21V4M6 5c4-2 7 2 12 0v9c-5 2-8-2-12 0"/>',
  bell: '<path d="M6 17h12c-1.2-1.3-1.5-3-1.5-6a4.5 4.5 0 0 0-9 0c0 3-.3 4.7-1.5 6zM10.5 20h3M12 6.5V4.5"/>', edit: '<path d="M4.5 19.5l1-4L16 5l3 3L8.5 18.5z"/>', trash: '<path d="M5 7h14M9.5 7V4.5h5V7M7 7l.8 13h8.4L17 7"/>',
};
export const icon = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.leaf}</svg>`;
// Name, colour and symbol of each kind of date.
export const EVENT_CATS = { birthday: ['Birthday', '#A98545', 'cake'], anniversary: ['Anniversary', '#A9705F', 'rings'], family: ['Family', '#71805C', 'home'], professional: ['Professional', '#5D7482', 'case'], medical: ['Medical', '#5C827B', 'cross'], exam: ['Examination', '#385644', 'cap'], travel: ['Travel', '#747694', 'plane'], deadline: ['Deadline', '#9A5B4B', 'flag'], personal: ['Personal', '#857455', 'leaf'] };
export const cat = e => EVENT_CATS[e.cat] || (e.cat === 'film' ? ['Film', '#8A4A50', 'cinema'] : EVENT_CATS.personal);

// The focus timer's ring: one clear arc, held by two olive branches of four leaves each, which fill as the day does.
export function wreath(pct, id = 'w', label = "of today's plan") {
  const r = 76, arc = 2 * Math.PI * r, n = 8, on = Math.round(n * pct / 100); let s = '';
  for (let i = 0; i < n; i++) { const side = i % 2 ? -1 : 1, k = Math.floor(i / 2), a = side * (163 - k * 19); s += `<path class="lf ${i < on ? 'on' : ''}" style="transition-delay:${i * 35}ms" transform="rotate(${a} 100 100) translate(100 9) scale(${side * 1.4} 1.4) rotate(${k % 2 ? 14 : -26})" d="M0 0C-4 -7 -12 -9 -19 -5C-15 2 -7 4 0 0Z"/>`; }
  return `<svg class="wreath" viewBox="-6 -6 212 212" role="img" aria-label="${pct}% ${label}" data-pct="${pct}" id="${id}"><circle cx="100" cy="100" r="${r}" class="trk"/><circle cx="100" cy="100" r="${r}" class="arc" transform="rotate(-90 100 100)" stroke-dasharray="${(arc * Math.min(100, pct) / 100).toFixed(1)} ${arc.toFixed(1)}" ${pct ? '' : 'stroke-opacity="0"'}/><path class="stem" d="M110 190.500A91 91 0 0 0 184 135M90 190.500A91 91 0 0 1 16 135"/>${s}</svg>`;
}

// The day as a stem across the card: it greens from left to right, leaf by leaf, and its flower opens when the day is full.
export function stem(pct) {
  const W = 318, end = W - 14, n = 13, f = x => 20 + 4 * Math.sin(x / 50), p = Math.min(100, pct), at = 2 + (end - 2) * p / 100;
  let d = '', s = ''; for (let x = 2; x <= end; x += 4) d += `${d ? 'L' : 'M'}${x} ${f(x).toFixed(1)}`;
  for (let i = 0; i < n; i++) { const x = 10 + i * 21.6, up = i % 2 ? -1 : 1; s += `<path class="lf ${x + 8 <= at ? 'on' : ''}" style="transition-delay:${i * 35}ms" transform="translate(${x.toFixed(1)} ${f(x).toFixed(1)}) rotate(${4 * up}) scale(1.05 ${1.05 * up})" d="M0 0C1 -7 7 -12 17 -12C17 -4 10 2 0 0Z"/>`; }
  return `<svg class="day-stem" viewBox="0 0 ${W} 40" role="img" aria-label="${pct}% of today's plan" data-pct="${pct}"><path class="trk" d="${d}"/><path class="arc" pathLength="100" d="${d}" stroke-dasharray="${p} 500" ${p ? '' : 'stroke-opacity="0"'}/>${s}<g class="bloom ${p === 100 ? 'on' : ''}" transform="translate(${W - 11} ${f(end).toFixed(1)})">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="5" rx="5" ry="3.6" transform="rotate(${a})"/>`).join('')}<circle r="2.4"/></g></svg>`;
}
