import { type CSSProperties, useState } from 'react';
import { cx } from '../../lib/cx';
import { getEnv } from '../../lib/env';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionDivider } from './SectionDivider';
import { SectionHeading } from './SectionHeading';

// Foto tim tidak masuk git atas permintaan pemilik proyek, jadi disimpan di
// bucket publik "team" di Supabase Storage (diunggah lewat dashboard). Alamat
// yang diawali "/" mengganti path apa pun yang terbawa di VITE_SUPABASE_URL.
const teamPhoto = (file: string) =>
  new URL(`/storage/v1/object/public/team/${file}`, getEnv().VITE_SUPABASE_URL).href;

// Foto dipotong 4:5 sesuai bingkai. Dengan foto tanpa latar,
// kepala menyembul di atas blok abu-abu. Urutannya diminta pemilik proyek:
// Ibrahim, Naila, Reihan, semuanya sama besar.
export const TEAM = [
  {
    name: 'Ibrahim Naufaltsaqif Handoko',
    role: 'Lead Developer & System Architect',
    photo: teamPhoto('ibrahim.webp'),
  },
  {
    name: 'Naila Ayu Farras Hanun',
    role: 'Product & Design Lead',
    photo: teamPhoto('naila.webp'),
  },
  {
    name: 'Reihan Remigia Rihi',
    role: 'Quality & Operations Lead',
    photo: teamPhoto('reihan.webp'),
  },
];

export function TeamSection() {
  return (
    <section id="tim" aria-labelledby="tim-judul" className={cx(SECTION, 'bg-cream-ledger')}>
      <SectionDivider shape="curve" className="text-green-900" />
      <Reveal effect="none" className={cx(CONTAINER, 'flex flex-col gap-14')}>
        <div className="reveal-item">
          <SectionHeading
            id="tim-judul"
            tone="cream"
            title="Kenalan dengan"
            accent="tim kami!"
            align="center"
          />
        </div>
        <ul className="mx-auto grid w-full max-w-[272px] gap-10 sm:max-w-[800px] sm:grid-cols-3 sm:gap-5 lg:gap-8">
          {TEAM.map((member, index) => (
            <li
              key={member.name}
              className="reveal-item"
              style={{ '--i': index + 1 } as CSSProperties}
            >
              <Member {...member} />
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}

function Member({ name, role, photo }: (typeof TEAM)[number]) {
  // Inisial dipakai kalau foto gagal dimuat, misalnya bucket belum diisi
  // atau project Supabase sedang di-pause.
  const [missing, setMissing] = useState(false);
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('');

  return (
    <article className="group flex flex-col gap-4">
      <div className="relative aspect-4/5 overflow-hidden">
        {/* Blok latar hanya tiga perempat tinggi foto, dan menyala saat
            diarahkan. */}
        <span
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-b from-stone-200 to-stone-400 transition-colors duration-300 group-hover:from-sun-200 group-hover:to-sun-400"
        />
        {missing ? (
          <span
            aria-hidden
            className="relative flex size-full items-center justify-center text-hero font-semibold text-green-900"
          >
            {initials}
          </span>
        ) : (
          <img
            src={photo}
            alt={`Foto ${name}`}
            width={640}
            height={800}
            loading="lazy"
            onError={() => setMissing(true)}
            className="relative size-full origin-bottom object-cover object-bottom motion-ok:transition-[scale] motion-ok:duration-500 motion-ok:group-hover:scale-105"
          />
        )}
      </div>
      <div className="flex flex-col gap-1">
        {/* Saat bersebelahan, nama yang panjang jadi dua baris, jadi tingginya
            disamakan supaya jabatan ketiganya sejajar. */}
        <h3 className="text-title font-semibold sm:min-h-[3.25rem]">
          <span className="box-decoration-clone transition-colors duration-300 group-hover:bg-sun-300">
            {name}
          </span>
        </h3>
        <p className="text-small text-ink-600">{role}</p>
      </div>
    </article>
  );
}
