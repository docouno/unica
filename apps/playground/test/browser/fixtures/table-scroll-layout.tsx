import { useState } from 'react';
import type { JSX } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@docouno/unica';

const headings = {
  en: [
    'Owner',
    'Last modified',
    'Review status',
    'Workspace',
    'Locale',
    'Source type',
    'Visibility',
    'Next review',
  ],
  ru: [
    'Владелец',
    'Последнее изменение',
    'Статус проверки',
    'Рабочая область',
    'Язык',
    'Тип источника',
    'Видимость',
    'Следующая проверка',
  ],
};

function LocalizedRecords({ lang }: { readonly lang: 'en' | 'ru' }): JSX.Element {
  const [sort, setSort] = useState<'ascending' | 'descending'>('ascending');
  const columns = headings[lang];
  return (
    <TableContainer
      lang={lang}
      data-testid={`records-${lang}`}
      aria-label={lang === 'en' ? 'Records in English' : 'Записи на русском'}
      style={{
        inlineSize: 'min(100%, 350px)',
        maxBlockSize: lang === 'ru' ? 160 : undefined,
        scrollbarWidth: 'none',
      }}
    >
      <Table stickyHeader={lang === 'ru'}>
        <TableHeader>
          <TableRow>
            <TableHead scope="colgroup" colSpan={columns.length}>
              {lang === 'en' ? 'Workspace records' : 'Записи рабочей области'}
            </TableHead>
          </TableRow>
          <TableRow>
            {columns.map((label, index) =>
              index === 1 ? (
                <TableHead
                  key={label}
                  sortDirection={sort}
                  onSort={() => setSort(sort === 'ascending' ? 'descending' : 'ascending')}
                >
                  {label}
                </TableHead>
              ) : (
                <TableHead key={label}>{label}</TableHead>
              ),
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableHead scope="row">
              {lang === 'en'
                ? 'Archive owner and alternate contact'
                : 'Владелец архива и его заместитель'}
            </TableHead>
            <TableCell>
              {lang === 'en'
                ? 'Verified after the last scheduled workspace review'
                : 'Подтверждено после последней плановой проверки рабочей области'}
            </TableCell>
            {columns.slice(2).map((label) => (
              <TableCell key={label}>–</TableCell>
            ))}
          </TableRow>
          {lang === 'ru' && (
            <TableRow>
              <TableHead scope="row">Редактор архива</TableHead>
              {columns.slice(1).map((label) => (
                <TableCell key={label}>–</TableCell>
              ))}
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export default function TableScrollLayout(): JSX.Element {
  return (
    <section id="layout">
      <TableContainer
        aria-label="Chart"
        style={{ width: 500, height: 100, scrollbarWidth: 'none' }}
      >
        <Table style={{ tableLayout: 'fixed' }}>
          <tbody>
            <tr>
              <td>
                <img alt="" id="chart" height={10} style={{ display: 'block', maxWidth: 'none' }} />
              </td>
            </tr>
          </tbody>
        </Table>
      </TableContainer>
      <TableContainer aria-label="Comparison" style={{ width: 400 }}>
        <Table style={{ width: 1000, tableLayout: 'fixed' }}>
          <colgroup>
            <col style={{ width: 'var(--leading-column, 100px)' }} />
            <col style={{ width: 160 }} />
            <col />
          </colgroup>
          <tbody>
            <tr>
              <td>Source</td>
              <td>
                <button type="button">Compare</button>
              </td>
              <td>Revised</td>
            </tr>
          </tbody>
        </Table>
      </TableContainer>
      <div style={{ marginBlockStart: 700 }}>
        <LocalizedRecords lang="en" />
        <LocalizedRecords lang="ru" />
      </div>
    </section>
  );
}
