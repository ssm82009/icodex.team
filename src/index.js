// الرقم الذي يبدأ منه العداد المعروض. قاعدة البيانات تحفظ التحميلات الفعلية فقط.
const START = 1000;

const countDownload = (db) =>
  db.prepare(
    "INSERT INTO downloads (app, count) VALUES ('barq', 1) ON CONFLICT (app) DO UPDATE SET count = count + 1"
  ).run();

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);

    if (pathname === '/api/barq/downloads') {
      try {
        const real = (await env.DB.prepare("SELECT count FROM downloads WHERE app = 'barq'").first('count')) ?? 0;
        return Response.json({ count: START + real }, { headers: { 'Cache-Control': 'no-store' } });
      } catch (e) {
        console.error('download count read failed', e);
        return Response.json({ error: 'unavailable' }, { status: 503 });
      }
    }

    const response = await env.ASSETS.fetch(request);

    // برامج التحميل تطلب الملف على أجزاء، فنحسب الجزء الأول فقط
    const range = request.headers.get('Range');
    const isStart = !range || /^bytes=0-/.test(range);
    if (/^\/downloads\/Barq-.+\.exe$/.test(pathname) && request.method === 'GET' && response.ok && isStart) {
      // فشل العداد لا يوقف التحميل
      ctx.waitUntil(countDownload(env.DB).catch((e) => console.error('download count write failed', e)));
    }
    return response;
  },
};
