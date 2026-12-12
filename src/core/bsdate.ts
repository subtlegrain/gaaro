// Bikram Sambat dates via nepali-date-converter (pinned 3.4.2). Months are 1-based here.
import NepaliDate from 'nepali-date-converter';
import { fmtNum, type Lang } from './format';

export interface YMD { y: number; m: number; d: number }

const MONTHS_NE = ['बैशाख', 'जेठ', 'असार', 'साउन', 'भदौ', 'असोज', 'कात्तिक', 'मंसिर', 'पुस', 'माघ', 'फागुन', 'चैत'];
const MONTHS_EN = ['Baisakh', 'Jestha', 'Asar', 'Shrawan', 'Bhadau', 'Asoj', 'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra'];

/** Calendar AD date (local Y-M-D, no time zone games) → BS. */
export function adToBs(ad: YMD): YMD {
  const n = NepaliDate.fromAD(new Date(ad.y, ad.m - 1, ad.d, 12));
  return { y: n.getYear(), m: n.getMonth() + 1, d: n.getDate() };
}

export function bsToAd(bs: YMD): YMD {
  const a = new NepaliDate(bs.y, bs.m - 1, bs.d).getAD();
  return { y: a.year, m: a.month + 1, d: a.date };
}

export function todayBs(now = new Date()): YMD {
  return adToBs({ y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() });
}

/** "२०८३ पुस २७" / "27 Poush 2083" */
export function fmtBs(bs: YMD, lang: Lang): string {
  if (lang === 'ne') return `${fmtNum(bs.y, 'ne').replace(/,/g, '')} ${MONTHS_NE[bs.m - 1]} ${fmtNum(bs.d, 'ne')}`;
  return `${bs.d} ${MONTHS_EN[bs.m - 1]} ${bs.y}`;
}
