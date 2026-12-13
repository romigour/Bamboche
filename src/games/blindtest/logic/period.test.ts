import { expect, test } from 'vitest';
import { periodLabel } from './period';

test.each([
  [[1981, 1999, 1985], 2026, 'des années 80 à 90'],
  [[2000, 2009, 2004], 2026, 'les années 2000'],
  [[1937, 2017], 2026, 'des années 30 à 2010'],
  [[1932, 2025], 2026, "des années 30 à aujourd'hui"],
  [[1990, 2026], 2026, "des années 90 à aujourd'hui"],
  [[2021, 2023], 2026, "depuis les années 2020"],
  [[1985, 1985], 2026, 'les années 80'],
  [[1999, 2003], 2026, 'des années 90 à 2000'],
])('période de %j (en %i) : « %s »', (years, now, label) => {
  expect(periodLabel(years, now)).toBe(label);
});

test('ignore les années inconnues', () => {
  expect(periodLabel([null, 1984, null, 1992], 2026)).toBe('des années 80 à 90');
  expect(periodLabel([null], 2026)).toBe('');
  expect(periodLabel([], 2026)).toBe('');
});
