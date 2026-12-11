import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { eq } from 'drizzle-orm';
import { verifySession, sessionCookieName } from '@/lib/auth';
import { db } from '@/lib/db';
import { trades } from '@/lib/schema';

export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string }> };
async function authorized() {
  return verifySession((await cookies()).get(sessionCookieName)?.value);
}
function validId(id: string) {
  const value = Number(id);
  return Number.isInteger(value) && value > 0 ? value : null;
}

export async function PUT(req: NextRequest, { params }: Context) {
  if (!await authorized()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!db) return NextResponse.json({ error: 'Database is not configured' }, { status: 503 });
  const id = validId((await params).id);
  if (!id) return NextResponse.json({ error: 'Invalid trade ID' }, { status: 400 });
  try {
    const b = await req.json();
    if (!b.symbol || !b.tradeDate || !['LONG', 'SHORT'].includes(b.position)) {
      return NextResponse.json({ error: 'Date, symbol and side are required.' }, { status: 400 });
    }
    const [updated] = await db.update(trades).set({
      market: b.market === 'FOREX' ? 'FOREX' : 'CRYPTO',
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
      notes: b.notes || null,
      updatedAt: new Date()
    }).where(eq(trades.id, id)).returning();
    if (!updated) return NextResponse.json({ error: 'Trade not found' }, { status: 404 });
    return NextResponse.json(updated);
  } catch (error) {
    console.error('Trade update failed:', error);
    return NextResponse.json({ error: 'Could not update trade. Check the database migration and entered values.' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  if (!await authorized()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!db) return NextResponse.json({ error: 'Database is not configured' }, { status: 503 });
  const id = validId((await params).id);
  if (!id) return NextResponse.json({ error: 'Invalid trade ID' }, { status: 400 });
  try {
    const [deleted] = await db.delete(trades).where(eq(trades.id, id)).returning({ id: trades.id });
    if (!deleted) return NextResponse.json({ error: 'Trade not found' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Trade delete failed:', error);
    return NextResponse.json({ error: 'Could not delete trade.' }, { status: 500 });
  }
}
