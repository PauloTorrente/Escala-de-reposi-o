// icones
const base = {
  width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
}
const I = (paths) => (props) => <svg {...base} {...props}>{paths}</svg>

export const IconBooks = I(<><path d="M4 4h4v16H4z" /><path d="M10 6h4v14h-4z" /><path d="m15.5 6.8 3.5-.9 3 13.3-3.5.9z" /></>)
export const IconPeople = I(<><circle cx="9" cy="8" r="3.2" /><path d="M3 19c.8-3.3 3.2-5 6-5s5.2 1.7 6 5" /><circle cx="17" cy="9" r="2.4" /><path d="M16.5 14c2.3.2 3.9 1.7 4.5 4" /></>)
export const IconCalendarX = I(<><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /><path d="m10 13 4 4m0-4-4 4" /></>)
export const IconSuitcase = I(<><rect x="3.5" y="7.5" width="17" height="12" rx="3" /><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17" /></>)
export const IconSliders = I(<><path d="M5 5v14M12 5v14M19 5v14" /><circle cx="5" cy="9" r="2" fill="var(--glass-solid)" /><circle cx="12" cy="15" r="2" fill="var(--glass-solid)" /><circle cx="19" cy="8" r="2" fill="var(--glass-solid)" /></>)
export const IconChevronL = I(<path d="m14.5 6-6 6 6 6" />)
export const IconChevronR = I(<path d="m9.5 6 6 6-6 6" />)
export const IconPlus = I(<path d="M12 5v14M5 12h14" />)
export const IconTrash = I(<><path d="M4.5 7h15M9.5 7V5h5v2M6.5 7l1 12.5h9l1-12.5" /></>)
export const IconPrint = I(<><path d="M7 9V4h10v5" /><rect x="3.5" y="9" width="17" height="8" rx="2.5" /><path d="M7 14h10v6H7z" /></>)
export const IconCopy = I(<><rect x="8.5" y="8.5" width="11" height="11" rx="2.5" /><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" /></>)
export const IconDownload = I(<><path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5" /><path d="M5 19.5h14" /></>)
export const IconUpload = I(<><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" /><path d="M5 19.5h14" /></>)
export const IconSparkle = I(<><path d="M12 3.5 13.8 9l5.7 1.8-5.7 1.8L12 18.5l-1.8-5.9L4.5 10.8 10.2 9z" /></>)
export const IconRefresh = I(<><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" /><path d="M19.5 4.5v4h-4" /></>)
export const IconSun = I(<><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></>)
export const IconMoon = I(<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z" />)
export const IconLamp = I(<><path d="M8 4h8l3 7H5z" /><path d="M12 11v7M8 20h8" /></>)
export const IconCheck = I(<path d="m5 12.5 4.5 4.5L19 7.5" />)
export const IconArrowR = I(<path d="M5 12h14m-5-5 5 5-5 5" />)
export const IconDots = I(<><circle cx="6" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="18" cy="12" r="1" /></>)
export const IconHelp = I(<><circle cx="12" cy="12" r="8.5" /><path d="M9.6 9.5a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.6" /><path d="M12 17h.01" /></>)
export const IconClose = I(<path d="m6 6 12 12M18 6 6 18" />)
export const IconSave = I(<><path d="M5 4.5h11l3.5 3.5v11.5h-14.5z" /><path d="M8 4.5v5h7v-5M8 19.5v-6h8v6" /></>)
