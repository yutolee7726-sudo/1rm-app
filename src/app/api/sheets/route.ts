import { NextRequest, NextResponse } from 'next/server';
import { readSheet, appendRow, overwriteSheet } from '@/lib/sheets';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [sheet1, comments, wod] = await Promise.all([
      readSheet('Sheet1'),
      readSheet('comments'),
      readSheet('today_wod'),
    ]);
    return NextResponse.json({ sheet1, comments, wod });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === 'append_sheet1') {
      await appendRow('Sheet1', body.row);
      return NextResponse.json({ ok: true });
    }
    if (action === 'append_comment') {
      await appendRow('comments', body.row);
      return NextResponse.json({ ok: true });
    }
    if (action === 'sync_sheet1') {
      const headers = ['name', 'exercise', 'weight', 'date', 'password', 'gender', 'memo'];
      const rows = body.records.map((r: any) => [
        r.name ?? '', r.exercise ?? '', r.weight ?? 0, r.date ?? '',
        r.password ? `'${String(r.password).replace(/^'/, '')}` : '',
        r.gender ?? '남성', r.memo ?? '',
      ]);
      await overwriteSheet('Sheet1', headers, rows);
      return NextResponse.json({ ok: true });
    }
    if (action === 'sync_comments') {
      const headers = ['name', 'comment', 'date'];
      const rows = body.records.map((r: any) => [r.name ?? '', r.comment ?? '', r.date ?? '']);
      await overwriteSheet('comments', headers, rows);
      return NextResponse.json({ ok: true });
    }
    if (action === 'sync_wod') {
      const headers = ['date', 'workout', 'description'];
      const rows = body.records.map((r: any) => [r.date ?? '', r.workout ?? '', r.description ?? '']);
      await overwriteSheet('today_wod', headers, rows);
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
