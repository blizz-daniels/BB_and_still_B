// Shared by the in-game iframe and the offline exporter.
export function drivePage(page: string, village: boolean) {
  const [from, to, first, end, arrival] = village
    ? ['Portside', 'Owu', 'Freight Avenue', 'Founders’ Square', 'Owu • Ancient Village of Old']
    : ['Old Town', 'Portside', 'Repair Alley', 'Harbour Lookout', 'Welcome to Portside'];
  return page
    .replaceAll('__ORIGIN__', from)
    .replaceAll('__DISTRICT__', to)
    .replaceAll('__START__', first)
    .replaceAll('__END__', end)
    .replaceAll('__ARRIVAL__', arrival);
}
