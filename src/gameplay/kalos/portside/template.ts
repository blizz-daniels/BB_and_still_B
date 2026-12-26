import { villageName, villageTitle } from '../owu/identity.ts';
// Shared by the in-game iframe and the offline exporter.
export function drivePage(
  page: string,
  village: boolean,
  civic = false,
  finance = false,
  estates = false,
  express = false,
) {
  const [from, to, first, end, arrival] = express
    ? ['The Estates', 'Kalagun', 'Lake Club', '12 Road 8', 'Charles & Reggie’s apartment']
    : estates
      ? ['Financial District', 'The Estates', 'Bankers Way', 'Lake Club', 'Alero Lake Club • The Estates']
      : finance
        ? [
            'Civic Heights',
            'Financial District',
            'Civic Boulevard',
            'Mega Park',
            'Mega Park • Financial District',
          ]
        : civic
          ? ['Old Town', 'Civic Heights', 'Upper Bank', 'Grand Assembly', 'Grand Assembly • Civic Heights']
          : village
            ? [
                'Portside',
                villageName,
                'Freight Avenue',
                'Founders’ Square',
                villageName + ' · ' + villageTitle,
              ]
            : ['Old Town', 'Portside', 'Repair Alley', 'Harbour Lookout', 'Welcome to Portside'];
  if (express)
    page = page.replace(
      '<div id="notice"',
      '<button id="skipCity" style="position:absolute;top:20%;left:var(--pad);border-radius:24px;background:#0c3534e8;border:1px solid #ffe6ac;padding:10px 14px;color:#ffe6ac;font-size:13px">Jump to expressway  ›</button><div id="notice"',
    );
  return page
    .replaceAll('__ORIGIN__', from)
    .replaceAll('__DISTRICT__', to)
    .replaceAll('__START__', first)
    .replaceAll('__END__', end)
    .replaceAll('__ARRIVAL__', arrival)
    .replaceAll('__SUBTITLE__', village ? villageTitle : 'Kings of Kala');
}
