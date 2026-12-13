import { useState } from 'react';
import { cx } from '../../lib/cx';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

// Foto tim ada di apps/web/public/team/ (tidak masuk git atas permintaan
// pemilik proyek), sudah dipotong 4:5 sesuai bingkai kartu.
export const TEAM = [
  { name: 'Naila Ayu Farras Hanun', photo: '/team/naila.webp' },
  { name: 'Reihan Remigia Rihi', photo: '/team/reihan.webp' },
  { name: 'Ibrahim Naufaltsaqif Handoko', photo: '/team/ibrahim.webp' },
];

export function TeamSection() {
  return (
    <section id="tim" aria-labelledby="tim-judul" className={cx(SECTION, 'bg-paper')}>
      <Reveal className={cx(CONTAINER, 'flex flex-col gap-12')}>
        <SectionHeading
          id="tim-judul"
          title="Kenalan dengan"
          accent="tim kami."
          description="Tiga mahasiswa Informatika Universitas Diponegoro yang membangun UIST."
          align="center"
        />
        <ul className="mx-auto grid w-full max-w-[320px] gap-8 sm:max-w-[960px] sm:grid-cols-3">
          {TEAM.map((member) => (
            <MemberCard key={member.name} {...member} />
          ))}
        </ul>
      </Reveal>
    </section>
  );
}

function MemberCard({ name, photo }: (typeof TEAM)[number]) {
  // Build dari GitHub tidak membawa folder foto, jadi inisial dipakai
  // sebagai gantinya.
  const [missing, setMissing] = useState(false);
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('');

  return (
    <li className="group relative flex flex-col overflow-hidden rounded-lg border border-line bg-paper shadow-card">
      <div className="aspect-4/5 overflow-hidden bg-green-100">
        {missing ? (
          <span
            aria-hidden
            className="flex size-full items-center justify-center text-hero font-semibold text-green-700"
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
            className="size-full object-cover motion-ok:transition-[scale] motion-ok:duration-300 motion-ok:group-hover:scale-[1.04]"
          />
        )}
      </div>
      <h3 className="p-5 text-center text-title font-semibold text-balance">{name}</h3>
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-[3px] origin-left scale-x-0 bg-green-700 transition-transform duration-200 group-hover:scale-x-100"
      />
    </li>
  );
}
