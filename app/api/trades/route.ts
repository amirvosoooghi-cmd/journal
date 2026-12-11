import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySession, sessionCookieName } from '@/lib/auth';
import { db } from '@/lib/db';
import { trades } from '@/lib/schema';
import { desc } from 'drizzle-orm';

export const runtime = 'nodejs';
async function authorized() {
  return verifySession((await cookies()).get(sessionCookieName)?.value);
}

export async function GET() {
  if (!await authorized()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!db) return NextResponse.json({ error: 'Database is not configured' }, { status: 503 });
  try {
    const rows = await db.select().from(trades).orderBy(desc(trades.tradeDate));
    return NextResponse.json(rows);
  } catch (error) {
    console.error('Trade list failed:', error);
    return NextResponse.json({ error: 'Could not read trades. Check that the database migration has been applied.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!await authorized()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!db) return NextResponse.json({ error: 'Database is not configured' }, { status: 503 });
  try {
    const b = await req.json();
    const market = b.market === 'FOREX' ? 'FOREX' : 'CRYPTO';
    if (!b.symbol || !b.tradeDate || !['LONG', 'SHORT'].includes(b.position)) {
      return NextResponse.json({ error: 'Date, symbol and side are required.' }, { status: 400 });
    }
    const [row] = await db.insert(trades).values({
      market,
      tradeDate: new Date(b.tradeDate),
      tag: b.tag || null,
      symbol: String(b.symbol).toUpperCase().trim(),
      session: b.session || null,
      move: b.move || null,
      position: b.position,
      entry: b.entry || null,
      riskPct: String(b.riskPct ?? 0.25),
      pnl: b.pnl === '' || b.pnl == null ? null : String(b.pnl),
      rr: b.rr === '' || b.rr == null ? null : String(b.rr),
      mfe: b.mfe === '' || b.mfe == null ? null : String(b.mfe),
      rangeTime: b.rangeTime || null,
      breakoutType: b.breakoutType || null,
      rangeQuality: b.rangeQuality || null,
      touches: b.touches === '' || b.touches == null ? null : Number(b.touches),
      trendFollowing: b.trendFollowing || null,
      reactionFrom: b.reactionFrom || null,
      emotions: Array.isArray(b.emotions) ? b.emotions : [],
      notes: b.notes || null
    }).returning();
    return NextResponse.json(row, { status: 201 });
  } catch (error) {
    console.error('Trade create failed:', error);
    return NextResponse.json({ error: 'Could not save trade. Check the database migration and entered values.' }, { status: 500 });
  }
}
