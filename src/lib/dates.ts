/** The local date of `now` as `YYYY-MM-DD`: the id of that day's list (D-06). Not UTC. */
export function todayListId(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const listDateFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

/** A list id (`YYYY-MM-DD`) as a short heading, e.g. "Fri 4 Dec". */
export function formatListDate(listId: string): string {
  const year = Number(listId.slice(0, 4));
  const month = Number(listId.slice(5, 7));
  const day = Number(listId.slice(8, 10));
  // new Date(y, m, d) is local midnight; new Date('YYYY-MM-DD') would be UTC and could shift a day.
  // en-GB puts a comma after the weekday ("Fri, 4 Dec"); the design has none.
  return listDateFormat.format(new Date(year, month - 1, day)).replace(',', '');
}
