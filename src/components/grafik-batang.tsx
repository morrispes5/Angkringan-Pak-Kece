// Grafik batang satu deret dengan Recharts. Ukuran dan letaknya mengikuti barChart di ui.js acuan.
// Dimuat terpisah lewat grafik.tsx supaya halaman tanpa grafik tidak ikut membawa Recharts.
import { useEffect, useRef, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis, type BarShapeProps } from 'recharts';
import { cn } from '@/lib/cn';
import { rupiahRingkas } from '@/lib/format';
import type { PropertiGrafik } from './grafik';

const ATAS = 26;
const SAMPING = 8;
const LEBAR_TERKECIL = 300;

export default function GrafikBatang({ data, tinggi, tampilNilai = true }: PropertiGrafik) {
  const wadah = useRef<HTMLDivElement>(null);
  const [lebar, setLebar] = useState(0);

  useEffect(() => {
    const el = wadah.current;
    if (!el) return;
    const pengamat = new ResizeObserver(() => setLebar(Math.max(LEBAR_TERKECIL, Math.round(el.clientWidth))));
    pengamat.observe(el);
    return () => pengamat.disconnect();
  }, []);

  const nilai = data.map((d) => d.nilai);
  const [terbesar, terkecil] = [Math.max(...nilai, 0), Math.min(...nilai, 0)];
  const adaRugi = terkecil < 0;
  // Bila semuanya 0, garis dasarnya berada di atas, sama seperti acuan.
  const rentang: [number, number] = terbesar === 0 && !adaRugi ? [-1, 0] : [terkecil * 1.18, terbesar * 1.12];

  const petak = (lebar - SAMPING * 2) / data.length;
  const lebarBatang = Math.max(4, Math.min(56, petak * 0.62));
  const tiapLabel = Math.max(1, Math.ceil(54 / petak));
  const nilaiTerlihat = tampilNilai && petak >= 34;
  const tinggiSumbu = (data.some((d) => d.sublabel) ? 44 : 28) + (adaRugi ? 14 : 0);
  const tinggiIsi = tinggi - ATAS - tinggiSumbu;
  const yLabel = ATAS + tinggiIsi + (adaRugi ? 14 : 0);

  function gambarBatang({ x, y, width, height, index }: BarShapeProps) {
    const d = data[index];
    if (!d) return <g />;
    const rugi = d.nilai < 0;
    const dasar = rugi ? Math.min(y, y + height) : y + height;
    const panjang = d.nilai === 0 ? 2 : Math.max(2, Math.abs(height));
    const atas = d.nilai === 0 ? dasar - 2 : rugi ? dasar : dasar - panjang;
    const tengah = x + width / 2;
    return (
      <g>
        <title>{`${d.judul}: ${d.keterangan ?? rupiahRingkas(d.nilai)}`}</title>
        {/* Daerah tunjuk setinggi grafik supaya batang yang pendek tetap mudah disorot. */}
        <rect x={tengah - petak / 2} y={0} width={petak} height={tinggi} fill="transparent" />
        <rect
          className={cn('bar', d.nilai === 0 ? 'dim' : rugi ? 'neg' : d.sorot && 'current')}
          x={x}
          y={atas}
          width={width}
          height={panjang}
          rx={Math.min(6, width / 3)}
        />
        {nilaiTerlihat && d.nilai !== 0 && (
          <text className={cn('value-label', rugi && 'rugi')} x={tengah} y={rugi ? atas + panjang + 13 : atas - 7} textAnchor="middle">
            {rupiahRingkas(d.nilai)}
          </text>
        )}
      </g>
    );
  }

  function tulisLabel({ x, index }: { x: number | string; index: number }) {
    const d = data[index];
    if (!d || (index % tiapLabel !== 0 && index !== data.length - 1)) return <g />;
    return (
      <g>
        <text className={cn('axis-label', d.sorot && 'sorot')} x={x} y={yLabel + 17} textAnchor="middle">
          {d.label}
        </text>
        {d.sublabel && (
          <text className="axis-label" x={x} y={yLabel + 32} textAnchor="middle">
            {d.sublabel}
          </text>
        )}
      </g>
    );
  }

  return (
    <div ref={wadah} style={{ height: tinggi }} aria-hidden="true">
      {lebar > 0 && (
        <BarChart
          className="chart"
          data={data}
          width={lebar}
          height={tinggi}
          margin={{ top: ATAS, right: SAMPING, bottom: 0, left: SAMPING }}
          barCategoryGap={0}
          accessibilityLayer={false}
        >
          <CartesianGrid
            vertical={false}
            horizontalPoints={[0.25, 0.5, 0.75, 1].map((f) => ATAS + tinggiIsi * (1 - f))}
            stroke="var(--line)"
            strokeDasharray="3 4"
          />
          {adaRugi && <ReferenceLine y={0} stroke="var(--line-nol)" />}
          <YAxis hide domain={rentang} />
          <XAxis dataKey="label" height={tinggiSumbu} interval={0} axisLine={false} tickLine={false} tick={tulisLabel} />
          <Bar dataKey="nilai" barSize={lebarBatang} shape={gambarBatang} isAnimationActive={false} />
        </BarChart>
      )}
    </div>
  );
}
