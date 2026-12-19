const { P, boards, icons } = {
  P: [
    ["Caio Rocha", "Santos FC", "Brazil", "LW", 21, 86, 42],
    ["Felix Berg", "Hamburg", "Germany", "CM", 19, 82, 32],
    ["Malik Traoré", "Lyon", "France", "ST", 24, 91, 78],
    ["Luca Riva", "Milano", "Italy", "CAM", 25, 90, 85],
    ["Min-jae Lee", "Seoul FC", "South Korea", "RW", 20, 81, 28],
    ["Rafa Silva", "Porto", "Portugal", "LB", 23, 84, 38],
    ["Jonas Klein", "Bremen", "Germany", "CB", 24, 87, 51],
    ["Ty Ellis", "London FC", "England", "LW", 19, 85, 54],
    ["Diego Mora", "Valencia", "Spain", "ST", 22, 83, 44],
    ["Moussa Koné", "Nice", "Ivory Coast", "CB", 23, 88, 60],
    ["Marco Leone", "Roma", "Italy", "CM", 21, 79, 22],
    ["Mateo Paz", "Rosario", "Argentina", "RW", 24, 89, 80],
    ["Emil Dahl", "Malmö", "Sweden", "GK", 22, 78, 16],
    ["André Reis", "Benfica", "Portugal", "RB", 20, 76, 15],
    ["Yasin Kaya", "Istanbul", "Türkiye", "CDM", 26, 80, 19],
    ["Amadou Sarr", "Rennes", "Senegal", "LW", 18, 77, 13],
  ],
  boards: [
    ["Summer targets", [0, 7, 3, 9, 13]],
    ["U21 prospects", [15, 4, 1, 7]],
    ["Left wingers", [7, 0, 15]],
  ],
  icons: {
    AdjustmentsHorizontal:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75"></path></svg>',
    ArrowDown:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 13.5 12 21m0 0-7.5-7.5M12 21V3"></path></svg>',
    ArrowLeft:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"></path></svg>',
    ArrowPath:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"></path></svg>',
    ArrowRight:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"></path></svg>',
    ArrowUpRight:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="m4.5 19.5 15-15m0 0H8.25m11.25 0v11.25"></path></svg>',
    ArrowUp:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 10.5 12 3m0 0 7.5 7.5M12 3v18"></path></svg>',
    ArrowsRightLeft:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5"></path></svg>',
    Bars3:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"></path></svg>',
    Bookmark:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z"></path></svg>',
    Briefcase:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 0 0 .75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 0 0-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0 1 12 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 0 1-.673-.38m0 0A2.18 2.18 0 0 1 3 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 0 1 3.413-.387m7.5 0V5.25A2.25 2.25 0 0 0 13.5 3h-3a2.25 2.25 0 0 0-2.25 2.25v.894m7.5 0a48.667 48.667 0 0 0-7.5 0M12 12.75h.008v.008H12v-.008Z"></path></svg>',
    CalendarDays:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5m-9-6h.008v.008H12v-.008ZM12 15h.008v.008H12V15Zm0 2.25h.008v.008H12v-.008ZM9.75 15h.008v.008H9.75V15Zm0 2.25h.008v.008H9.75v-.008ZM7.5 15h.008v.008H7.5V15Zm0 2.25h.008v.008H7.5v-.008Zm6.75-4.5h.008v.008h-.008v-.008Zm0 2.25h.008v.008h-.008V15Zm0 2.25h.008v.008h-.008v-.008Zm2.25-4.5h.008v.008H16.5v-.008Zm0 2.25h.008v.008H16.5V15Z"></path></svg>',
    ChartBar:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z"></path></svg>',
    Check:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5"></path></svg>',
    ChevronLeft:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5"></path></svg>',
    ChevronRight:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5"></path></svg>',
    Clock:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"></path></svg>',
    Cog6Tooth:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z"></path><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"></path></svg>',
    Envelope:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75"></path></svg>',
    ExclamationCircle:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"></path></svg>',
    ExclamationTriangle:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"></path></svg>',
    Forward:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M3 8.689c0-.864.933-1.406 1.683-.977l7.108 4.061a1.125 1.125 0 0 1 0 1.954l-7.108 4.061A1.125 1.125 0 0 1 3 16.811V8.69ZM12.75 8.689c0-.864.933-1.406 1.683-.977l7.108 4.061a1.125 1.125 0 0 1 0 1.954l-7.108 4.061a1.125 1.125 0 0 1-1.683-.977V8.69Z"></path></svg>',
    LockClosed:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"></path></svg>',
    LockOpen:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 10.5V6.75a4.5 4.5 0 1 1 9 0v3.75M3.75 21.75h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H3.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"></path></svg>',
    MagnifyingGlass:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"></path></svg>',
    Map: '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498 4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 0 0-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0Z"></path></svg>',
    PencilSquare:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10"></path></svg>',
    Plus: '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"></path></svg>',
    QrCode:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 3.75 9.375v-4.5ZM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5ZM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 13.5 9.375v-4.5Z"></path><path stroke-linecap="round" stroke-linejoin="round" d="M6.75 6.75h.75v.75h-.75v-.75ZM6.75 16.5h.75v.75h-.75v-.75ZM16.5 6.75h.75v.75h-.75v-.75ZM13.5 13.5h.75v.75h-.75v-.75ZM13.5 19.5h.75v.75h-.75v-.75ZM19.5 13.5h.75v.75h-.75v-.75ZM19.5 19.5h.75v.75h-.75v-.75ZM16.5 16.5h.75v.75h-.75v-.75Z"></path></svg>',
    QuestionMarkCircle:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 5.25h.008v.008H12v-.008Z"></path></svg>',
    RectangleGroup:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 7.125C2.25 6.504 2.754 6 3.375 6h6c.621 0 1.125.504 1.125 1.125v3.75c0 .621-.504 1.125-1.125 1.125h-6a1.125 1.125 0 0 1-1.125-1.125v-3.75ZM14.25 8.625c0-.621.504-1.125 1.125-1.125h5.25c.621 0 1.125.504 1.125 1.125v8.25c0 .621-.504 1.125-1.125 1.125h-5.25a1.125 1.125 0 0 1-1.125-1.125v-8.25ZM3.75 16.125c0-.621.504-1.125 1.125-1.125h5.25c.621 0 1.125.504 1.125 1.125v2.25c0 .621-.504 1.125-1.125 1.125h-5.25a1.125 1.125 0 0 1-1.125-1.125v-2.25Z"></path></svg>',
    ShieldCheck:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z"></path></svg>',
    Sparkles:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z"></path></svg>',
    Square3Stack3D:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M6.429 9.75 2.25 12l4.179 2.25m0-4.5 5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0 4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m11.142 0-5.571 3-5.571-3"></path></svg>',
    Squares2X2:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z"></path></svg>',
    Trash:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"></path></svg>',
    UserGroup:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z"></path></svg>',
    UserMinus:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M22 10.5h-6m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM4 19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 10.374 21c-2.331 0-4.512-.645-6.374-1.766Z"></path></svg>',
    User: '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"></path></svg>',
    XMark:
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"></path></svg>',
  },
}
const $ = (s) => document.querySelector(s),
  all = (s) => Array.from(document.querySelectorAll(s))
const body = document.body,
  active = body.dataset.page,
  app = body.classList.contains("app")
const params = new URLSearchParams(location.search)
const icon = (k) => icons[k] || ""
const navItems = [
  ["index", "Discover", "Squares2X2"],
  ["search", "Search", "MagnifyingGlass"],
  ["players", "Players", "UserGroup"],
  ["compare", "Compare", "ArrowsRightLeft"],
  ["watchlists", "Watchlists", "Bookmark"],
  ["shadow-team", "Squad builder", "RectangleGroup"],
  ["recruitment", "Recruitment", "Briefcase"],
  ["help", "Help center", "QuestionMarkCircle"],
  ["profile", "My account", "Cog6Tooth"],
  ["vorlagen", "Alle Vorlagen", "Square3Stack3D"],
]
function nav(indices) {
  return indices
    .map((i) => {
      const [key, label, ic] = navItems[i]
      return `<a href="${key}.html" ${key === active ? 'aria-current="page"' : ""}>${icon(ic)}${label}</a>`
    })
    .join("")
}
const brand = `<a class="brand" href="${app ? "index" : "guest"}.html" aria-label="MJD Football Scout"><svg aria-hidden="true" viewBox="0 0 42 46" fill="none">
<path fill="currentColor" d="M1 5 21 0l20 5v16q0 15-20 25Q1 36 1 21Z"/>
<g fill="none" stroke="white" stroke-width="2.25"><path d="M7 10 21 6l14 4M7 17l14-4 14 4v5q0 9-14 17Q7 31 7 22ZM21 13v26"/><circle cx="21" cy="24" r="5"/></g></svg><span>MJD<span> Scout</span></span></a>`
const profile = `<a href="profile.html" class="user" aria-label="Alex Morgan • My account"><span>AM</span></a>`
const drawer = `<nav class="sections">${nav([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])}</nav>`
const searchBox = `<form class="global find" action="search.html">${icon("MagnifyingGlass")}<input aria-label="Search local players" name="query" type="search" autocomplete="off" placeholder="Search players…"><kbd>⌘ K</kbd></form>`
const bar = `<header><div class="topnav">
${brand}<nav aria-label="Sections">${nav(app ? [0, 2, 3, 4, 5, 6] : [1, 2, 7])}</nav>
<div class="tools">${app ? searchBox + `<a class="quick icon" aria-label="Search players" href="search.html">${icon("MagnifyingGlass")}</a><a href="help.html" class="icon" aria-label="Help">${icon("QuestionMarkCircle")}</a>` + profile : '<a class="btn dark" href="login.html">Sign in</a>'}</div>
</div></header>${app ? `<nav class="mobile" aria-label="Primary">${nav([0, 1, 2, 5])}<button data-action="more">${icon("Bars3")}More</button></nav>` : ""}`

$("main").insertAdjacentHTML("beforebegin", bar)
body.insertAdjacentHTML(
  "beforeend",
  `<footer><a class="textlink" href="vorlagen.html" lang="de">${icon("Square3Stack3D")}Alle Vorlagen</a><a href="privacy.html">Privacy</a><a href="terms.html">Terms</a><a href="cookies.html">Cookies</a><a href="impressum.html">Impressum</a><a href="delete-account.html">Delete account</a><a href="guest.html">Public home</a></footer><dialog aria-labelledby="modal-heading"></dialog><div class="toast" role="status"></div>`,
)
all("[data-icon]").forEach((node) => (node.outerHTML = icon(node.dataset.icon)))
const modal = $("dialog")
function openModal(title, content) {
  modal.innerHTML = `<div class="row"><h2 id="modal-heading">${title}</h2><button class="icon" aria-label="Close" data-action="close">${icon("XMark")}</button></div>${content}`
  if (!modal.open) modal.showModal()
}
let timer
function notice(msg = "Preview only · No changes saved.") {
  $(".toast").textContent = msg
  clearTimeout(timer)
  timer = setTimeout(() => ($(".toast").textContent = ""), 3200)
}
const tab = $(".tabs a[aria-current]")
if (tab) tab.parentElement.scrollLeft = Math.max(0, tab.offsetLeft - 28)
if ($(".slot")) $(".slot").classList.add("chosen")
if ($(".switch")) all(".switch button").forEach((el, i) => el.setAttribute("aria-pressed", String(i === 0)))
if ($("#filters")) $('[data-action="filters"]').setAttribute("aria-expanded", "false")
document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && app) {
    e.preventDefault()
    if ($(".global")?.offsetWidth) $(".global input").focus()
    else location.href = "search.html"
  }
})
function portrait(i) {
  return `<span class="face" aria-hidden="true" style="--x:${((i % 4) * 100) / 3}%;--y:${(Math.floor(i / 4) * 100) / 3}%"></span>`
}
function who(i) {
  const [name, club, , pos] = P[i]
  return `<a href="player.html?p=${i}" class="who">${portrait(i)}<span><b>${name}</b><small>${club} · ${pos}</small></span></a>`
}
const ids = P.map((_, i) => i)
const pid = ids.includes(+params.get("p")) ? +params.get("p") : 0
const boardId = [0, 1, 2].includes(+params.get("list")) ? +params.get("list") : 0
const find = $("main [type=search]")
const table = $("tbody")
const originalRows = all("[data-p]")
let offset = 0
const pageSize = 10
function filter(start = 0) {
  offset = typeof start === "number" ? start : 0
  const q = find.value.toLowerCase().trim()
  originalRows.forEach((row) => {
    const data = P[+row.dataset.p]
    const ageIndex = $("#ages")?.selectedIndex || 0
    const ageMatches = [
      true,
      data[4] < 20,
      data[4] >= 20 && data[4] <= 30,
      data[4] > 30 && data[4] <= 40,
      data[4] > 40,
    ][ageIndex]
    row.hidden = !(
      ageMatches &&
      data.slice(0, 4).join(" ").toLowerCase().includes(q) &&
      all("[data-key]").every((s) => !s.selectedIndex || data[s.dataset.key] === s.value) &&
      all("[data-range]").every(
        (s) =>
          s.value === "" ||
          (s.dataset.dir === "0" ? data[s.dataset.range] >= +s.value : data[s.dataset.range] <= +s.value),
      )
    )
  })
  const visible = originalRows.filter((r) => !r.hidden)
  $(".empty").hidden = visible.length > 0
  if ($("#range")) {
    const end = Math.min(offset + pageSize, visible.length)
    $("#range").textContent = visible.length
      ? offset + 1 + "–" + end + " of " + visible.length + " players"
      : "0 players"
    $('[data-action="prev"]').disabled = offset === 0
    $('[data-action="next"]').disabled = end >= visible.length
    visible.forEach((tr, i) => (tr.hidden = i < offset || i >= end))
  }
}
if (find) {
  find.value = params.get("query") || ""
  find.oninput = filter
  find.onkeydown = (e) => {
    if (e.key === "Enter" && active === "search") search()
  }
  all("[data-key],[data-range],#ages").forEach((s) => (s.oninput = filter))
  filter()
}
function search() {
  if (find.value.trim().length < 3) {
    notice("Enter at least 3 letters.")
    find.focus()
    return
  }
  $(".suggestions h2").textContent = "Search results"
  filter()
  notice("Showing sample results only.")
}
const sort = (key, subset = ids) =>
  [...subset].sort((a, b) =>
    key === 0 ? P[a][0].localeCompare(P[b][0]) : (P[a][key] - P[b][key]) * (key === 4 ? 1 : -1),
  )
if ($("#sort")) {
  const reorder = () => {
    const key = [5, 4, 6, 0, -1][$("#sort").selectedIndex]
    const direction = $("#direction").selectedIndex
    const order = key === -1 ? ids.slice() : sort(key)
    if (direction && direction !== ([0, 4].includes(key) ? 1 : 2)) order.reverse()
    order.forEach((i) => table.append($('[data-p="' + i + '"]')))
    originalRows.splice(0, originalRows.length, ...all("[data-p]"))
    filter()
  }
  $("#sort").onchange = reorder
  $("#direction").onchange = reorder
}
function fillTable(picks, kind) {
  table.innerHTML = picks
    .map((i) => {
      const [name, club, nation, pos, age, elo, value] = P[i]
      const move = ["up", "down", "delete"]
        .map(
          (d) =>
            `<button class="icon" aria-label="${d === "delete" ? "Remove " + name : "Move " + name + " " + d}" data-action="${d}">${icon(d === "up" ? "ArrowUp" : d === "down" ? "ArrowDown" : "Trash")}</button>`,
        )
        .join("")
      return `<tr data-p="${i}">${kind === "rank" ? "<td></td>" : ""}<td>${who(i)}</td>${kind === "rank" ? "" : "<td>" + nation + "</td>"}<td><span class="tag">${pos}</span></td><td>${age}</td><td><span class="tag score">${elo}</span></td><td>€${value}m</td><td>${kind === "board" ? '<div class="flex">' + move + "</div>" : `<button class="icon" data-action="bookmark" aria-label="Save ${name} to watchlist">${icon("Bookmark")}</button>`}</td></tr>`
    })
    .join("")
  originalRows.splice(0, originalRows.length, ...all("[data-p]"))
}
if ($(".profile")) {
  all("[data-val]").forEach((s) => (s.textContent = P[pid][s.dataset.val]))
  $(".profile .face").outerHTML = portrait(pid)
  all('.tabs a, a[href="attributes.html"],.profile a').forEach((a) => (a.href += "?p=" + pid))
}
if ($("#candidate")) {
  $("#candidate").selectedIndex = pid
  $("#stage").selectedIndex = Math.min(6, Math.max(0, parseInt(params.get("stage")) || 0))
  $("#priority").selectedIndex = pid % 4
}
if ($(".board-detail")) {
  $('[data-board="' + boardId + '"]').setAttribute("aria-current", "page")
  $(".board-detail h2").textContent = boards[boardId][0]
  $(".board-detail a").href += "?list=" + boardId
  fillTable(boards[boardId][1], "board")
  filter()
}
if ($('[name="board-name"]')?.value) $('[name="board-name"]').value = boards[boardId][0]
if (active === "compare" && params.has("p"))
  all("tbody input").forEach((el) => (el.checked = +el.closest("tr").dataset.p === pid))
if ($("#comparison")) {
  const picks = [
    ...new Set(
      (params.get("ids") || "0,1")
        .split(",")
        .map(Number)
        .filter((x) => ids.includes(x)),
    ),
  ]
  if (picks.length >= 2) {
    const leaders = [5, 6, 4].map((key) => picks.filter((i) => P[i][key] === P[sort(key, picks)[0]][key]))
    // Sample players are ordered by last update, newest first.
    leaders.push([Math.min(...picks)])
    all(".stats strong").forEach((el, i) => (el.textContent = leaders[i].map((j) => P[j][0]).join(" / ")))
    const score = (i) => leaders.filter((group) => group.includes(i)).length
    fillTable(
      [...picks].sort((a, b) => score(b) - score(a)),
      "results",
    )
    $("th:last-child").textContent = "Score"
    all("tbody tr").forEach((tr) => (tr.lastElementChild.textContent = score(+tr.dataset.p)))

    all('a[href="compare.html"]').forEach((a) => (a.href += "?ids=" + picks))
  }
} else if (active === "compare" && params.has("ids")) {
  const picks = params.get("ids").split(",")
  all("tbody input").forEach((el) => (el.checked = picks.includes(el.closest("tr").dataset.p)))
}
let selectedButton
document.addEventListener("click", (e) => {
  const button = e.target.closest("[data-action]")
  if (!button) return
  const action = button.dataset.action
  const row = button.closest("tr")
  if (action.startsWith("rank-")) {
    all(".switch button").forEach((b) => {
      b.classList.toggle("chosen", b === button)
      b.setAttribute("aria-pressed", String(b === button))
    })
    fillTable(sort([5, 4, 6][+action.at(-1)]).slice(0, 6), "rank")
    return
  }
  if (action.startsWith("slot-")) {
    const i = +action.split("-")[1]
    all(".slot").forEach((b) => b.classList.toggle("chosen", b === button))
    $(".lineup h2").textContent = P[i][3] + " · Candidates"
    const others = ids
      .filter((j) => !$('.slot[data-action="slot-' + j + '"]'))
      .sort((a, b) => Number(P[b][3] === P[i][3]) - Number(P[a][3] === P[i][3]))
      .slice(0, 2)
    all(".lineup .who").forEach((a, k) => (a.outerHTML = who([i, ...others][k])))
    return
  }
  switch (action) {
    case "more":
      openModal("Menu", drawer + nav([9]) + profile)
      break
    case "close":
      modal.close()
      break
    case "search":
      search()
      break
    case "filters":
      $("#filters").hidden = !$("#filters").hidden
      button.setAttribute("aria-expanded", String(!$("#filters").hidden))
      break
    case "prev":
    case "next":
      filter(offset + (action === "next" ? pageSize : -pageSize))
      $(".filtercard").scrollIntoView()
      break
    case "reset":
      find.value = ""
      all("[data-range]").forEach((s) => (s.value = ""))
      all("select").forEach((s) => (s.selectedIndex = 0))
      $("#sort").onchange()
      filter()
      break
    case "compare-all":
      location.href = "results.html?ids=" + ids
      break
    case "compare": {
      const picks = all("tbody input:checked").map((el) => el.closest("tr").dataset.p)
      if (picks.length < 2) notice("Select at least two players.")
      else location.href = "results.html?ids=" + picks
      break
    }
    case "up":
      if (row.previousElementSibling) row.previousElementSibling.before(row)
      break
    case "down":
      if (row.nextElementSibling) row.nextElementSibling.after(row)
      break
    case "bookmark":
      selectedButton = button
      openModal(
        "Save to watchlist",
        boards
          .map(([t]) => `<button class="btn" data-action="saved">${icon("Bookmark")}${t}</button>`)
          .join(""),
      )
      break
    case "saved":
      selectedButton.classList.add("saved")
      modal.close()
      notice("Watchlist selected · Preview only.")
      break
    case "pick":
      openModal(
        "Choose a player",
        ids.map((i) => `<button class="btn" data-action="add">${icon("Plus")}${P[i][0]}</button>`).join(""),
      )
      break
    case "add":
      if (modal.open) modal.close()
      else button.textContent = "Added"
      notice()
      break
    case "delete":
    case "deactivate":
    case "disable":
    case "update":
      openModal(
        (button.getAttribute("aria-label") || button.innerText) + "?",
        `<p>Preview only. This action will not change any data.</p><div class="row"><button class="btn" data-action="close">Cancel</button><button class="btn danger" data-action="preview">Confirm</button></div>`,
      )
      break
    default:
      if (modal.open) modal.close()
      notice()
  }
})
// The six editorial photos share one 3 × 2 sheet. Indexes refer to the local player list.
const radarIds = [2, 1, 0, 3, 7, 4]
const featurePhoto = (i) => `style="--col:${i % 3};--row:${Math.floor(i / 3)}"`
const flags = ["🇫🇷", "🇩🇪", "🇧🇷", "🇮🇹", "🏴󠁧󠁢󠁥󠁮󠁧󠁿", "🇰🇷"]
const strip = $(".radar-list")
if (strip) {
  strip.innerHTML = radarIds
    .map((id, i) => {
      const [name, club, nation, pos, age, elo] = P[id]
      return `<article class="feature" ${featurePhoto(i)}>
  <a href="player.html?p=${id}"><span class="rating">${elo}<small>ELO</small></span>
  <div class="caption"><h2>${name}</h2><p><span role="img" aria-label="${nation}">${flags[i]}</span> ${club} <i></i> ${pos} <i></i> ${age} yrs</p></div></a>
  <button type="button" class="icon" data-action="bookmark" aria-label="Save ${name}">${icon("Bookmark")}</button>
  </article>`
    })
    .join("")
  const cards = all(".feature")
  function update() {
    const idx = Math.round(strip.scrollLeft / cards[1].offsetLeft)
    const last = Math.min(6, idx + Math.round(strip.clientWidth / cards[1].offsetLeft))
    $(".radar-prev").disabled = strip.scrollLeft <= 1
    $(".radar-next").disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1
    $(".counter").textContent = idx + 1 + "–" + last + " / 6"
  }
  function slide(dir) {
    const next = Math.round(strip.scrollLeft / cards[1].offsetLeft) + dir
    strip.scrollTo({ left: cards[Math.max(0, Math.min(next, 5))].offsetLeft })
  }
  $(".radar-prev").onclick = () => slide(-1)
  $(".radar-next").onclick = () => slide(1)
  strip.addEventListener("scroll", update, { passive: true })
  window.addEventListener("resize", update)
  update()
}
if ($(".squad-preview")) {
  const lines = [[0, 2, 4], [1, 14, 10], [5, 6, 9, 13], [12]]
  $(".squad-preview").innerHTML = lines
    .map(
      (line) =>
        `<div class="line">${line.map((i) => `<a class="slot" href="player.html?p=${i}" aria-label="${P[i][0]} • ${P[i][3]}">${portrait(i)}<span>${P[i][0].split(" ").at(-1)}</span></a>`).join("")}</div>`,
    )
    .join("")
}
if ($(".profile") && radarIds.includes(pid)) {
  $(".profile .face").outerHTML =
    `<div aria-hidden="true" class="feature portrait" ${featurePhoto(radarIds.indexOf(pid))}></div>`
}

// For a pair, show measurements on a common scale within each row.
if ($("#comparison") && all("tbody tr").length === 2) {
  const pair = all("tbody tr").map((row) => Number(row.dataset.p))
  if (params.get("ids")?.split(",")[0] === String(pair[1])) pair.reverse()
  const playerLink = (id) => {
    const [name, club, , pos] = P[id]
    const spot = radarIds.indexOf(id)
    const photo = spot < 0 ? portrait(id) : `<span class="feature" ${featurePhoto(spot)}></span>`
    return `<a class="opponent" href="player.html?p=${id}">${photo}<div><h2>${name}</h2><small>${club} · ${pos}</small></div></a>`
  }
  const metrics = [
    ["ELO", 5, 100],
    ["Age", 4, 40],
    ["Market value", 6, 100],
  ]
  const bars = metrics
    .map(([label, field, ceiling]) => {
      const values = pair.map((id) => P[id][field])
      const bar = (value) =>
        `<div><b>${field === 6 ? "€" + value + "m" : value}</b><div class="meter"><i style="width:${(100 * value) / ceiling}%"></i></div></div>`
      return `<div class="duel-row">${bar(values[0])}<span>${label}</span>${bar(values[1])}</div>`
    })
    .join("")
  $("#comparison").insertAdjacentHTML(
    "afterbegin",
    `<section class="duel" aria-label="Head to head"><div class="duel-row">${playerLink(pair[0])}<strong>VS</strong>${playerLink(pair[1])}</div>${bars}</section>`,
  )
}
if (active === "compare" && !$("#comparison")) {
  const resultsLink = $('.tabs a[href="results.html"]')
  const syncSelection = () => {
    const picks = all("tbody input:checked").map((el) => el.closest("tr").dataset.p)
    resultsLink.href = "results.html?ids=" + picks
    resultsLink.textContent = "Results (" + picks.length + ")"
    resultsLink.setAttribute("aria-disabled", String(picks.length < 2))
  }
  table.addEventListener("change", syncSelection)
  resultsLink.onclick = (e) => {
    if (resultsLink.getAttribute("aria-disabled") === "true") {
      e.preventDefault()
      notice("Select at least two players.")
    }
  }
  syncSelection()
}
