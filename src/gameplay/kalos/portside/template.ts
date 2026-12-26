import { villageName, villageTitle } from '../owu/identity.ts';
// Shared by the in-game iframe and the offline exporter.
export function drivePage(page: string, village: boolean, civic = false, finance = false, estates = false) {
  const [from, to, first, end, arrival] = estates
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
  return page
    .replaceAll('__ORIGIN__', from)
    .replaceAll('__DISTRICT__', to)
    .replaceAll('__START__', first)
    .replaceAll('__END__', end)
    .replaceAll('__ARRIVAL__', arrival)
    .replaceAll('__SUBTITLE__', village ? villageTitle : 'Kings of Kala');
}
