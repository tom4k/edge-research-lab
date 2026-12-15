import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { sql } from '@/lib/db';
import { DEFAULT_THEME } from '@/lib/theme';
import { getLabData } from '@/lib/getLabData';
import { requireAdmin } from '@/lib/requireAdmin';
import { LabData, Publication } from '@/lib/types';

export const dynamic = 'force-dynamic';

function toPublicationRow(pub: Publication) {
  return {
    title: pub.title,
    authors: pub.authors,
    venue: pub.venue,
    year: pub.year,
    type: pub.type || 'Journal',
    doi: pub.doi || '',
    url: pub.url || '',
    featured: pub.featured || false,
    isLabRelevant: pub.isLabRelevant ?? false,
    externalId: pub.externalId || null,
    personId: pub.personId || null
  };
}

export async function GET() {
  const data = await getLabData();
  return NextResponse.json({ success: true, data, source: 'server' });
}

export async function POST(request: Request) {
  const { response: denied } = await requireAdmin(request);
  if (denied) return denied;

  try {
    const body: LabData = await request.json();
    const hasDb = !!(process.env.DATABASE_URL || process.env.POSTGRES_PRISMA_URL);

    if (!hasDb) {
      return NextResponse.json({ success: true, message: 'Saved to local state only (no database connected)', synced: false });
    }

    const { settings, research, people, publications, projects, news } = body;

    // 1. Update Lab Settings
    if (settings) {
      await prisma.labSetting.upsert({
        where: { id: 1 },
        update: {
          labName: settings.labName,
          shortName: settings.shortName,
          subtitle: settings.subtitle,
          tagline: settings.tagline,
          heroTitle: settings.heroTitle,
          heroDescription: settings.heroDescription,
          description: settings.description,
          email: settings.email,
          phone: settings.phone,
          location: settings.location,
          website: settings.website,
          themePreset: settings.themePreset || 'cyber-blue',
          themeMode: settings.themeMode || DEFAULT_THEME,
          activePages: settings.activePages as any
        },
        create: {
          id: 1,
          labName: settings.labName,
          shortName: settings.shortName,
          subtitle: settings.subtitle,
          tagline: settings.tagline,
          heroTitle: settings.heroTitle,
          heroDescription: settings.heroDescription,
          description: settings.description,
          email: settings.email,
          phone: settings.phone,
          location: settings.location,
          website: settings.website,
          themePreset: settings.themePreset || 'cyber-blue',
          themeMode: settings.themeMode || DEFAULT_THEME,
          activePages: settings.activePages as any
        }
      });
    }

    // 2. Sync Research Areas
    if (Array.isArray(research)) {
      await prisma.researchArea.deleteMany({});
      for (const item of research) {
        await prisma.researchArea.create({
          data: {
            id: item.id,
            title: item.title,
            icon: item.icon || 'EI',
            description: item.description,
            tags: item.tags || []
          }
        });
      }
    }

    // 3. Sync People
    if (Array.isArray(people)) {
      if (sql) {
        try {
          const orderIds = people.map((p) => p.id);
          await sql`
            INSERT INTO lab_collections (collection_name, items, updated_at)
            VALUES ('people_order', CAST(${JSON.stringify(orderIds)}::text AS jsonb), NOW())
            ON CONFLICT (collection_name)
            DO UPDATE SET items = CAST(${JSON.stringify(orderIds)}::text AS jsonb), updated_at = NOW();
          `;
        } catch (err) {
          console.warn('Could not sync people_order to lab_collections:', err);
        }
      }

      const incomingPersonIds = people.map((p) => p.id);
      await prisma.person.deleteMany({
        where: { id: { notIn: incomingPersonIds } }
      });
      for (const p of people) {
        await prisma.person.upsert({
          where: { id: p.id },
          update: {
            name: p.name,
            role: p.role,
            group: p.group,
            bio: p.bio || '',
            interests: p.interests,
            email: p.email,
            image: p.image || '',
            scholarUrl: p.scholarUrl || '',
            orcid: p.orcid || '',
            dblpId: p.dblpId || '',
            linkedin: p.linkedin || ''
          },
          create: {
            id: p.id,
            name: p.name,
            role: p.role,
            group: p.group,
            bio: p.bio || '',
            interests: p.interests,
            email: p.email,
            image: p.image || '',
            scholarUrl: p.scholarUrl || '',
            orcid: p.orcid || '',
            dblpId: p.dblpId || '',
            linkedin: p.linkedin || ''
          }
        });
      }
    }

    // 4. Sync Publications
    if (Array.isArray(publications)) {
      const incomingPubIds = publications.map((pub) => pub.id);
      await prisma.publication.deleteMany({
        where: { id: { notIn: incomingPubIds } }
      });

      // createMany skips rows that already exist, so edits to those are written separately.
      const existingPubs = await prisma.publication.findMany();
      const existingById = new Map(existingPubs.map((pub) => [pub.id, pub]));
      const changedPubs = publications
        .map((pub) => ({ id: pub.id, data: toPublicationRow(pub) }))
        .filter(({ id, data }) => {
          const current = existingById.get(id);
          return (
            current &&
            (Object.keys(data) as (keyof typeof data)[]).some(
              (key) => (current[key] ?? '') !== (data[key] ?? '')
            )
          );
        });
      for (let i = 0; i < changedPubs.length; i += 50) {
        await prisma.$transaction(
          changedPubs.slice(i, i + 50).map(({ id, data }) =>
            prisma.publication.update({ where: { id }, data })
          )
        );
      }

      if (publications.length > 0) {
        for (let i = 0; i < publications.length; i += 50) {
          const chunk = publications.slice(i, i + 50);
          await prisma.publication.createMany({
            data: chunk.map((pub) => ({ id: pub.id, ...toPublicationRow(pub) })),
            skipDuplicates: true
          });
        }
      }
    }

    // 5. Sync Projects
    if (Array.isArray(projects)) {
      await prisma.project.deleteMany({});
      for (const proj of projects) {
        await prisma.project.create({
          data: {
            id: proj.id,
            title: proj.title,
            summary: proj.summary,
            status: proj.status || 'Ongoing',
            lead: proj.lead,
            funding: proj.funding || '',
            start: proj.start,
            end: proj.end,
            tags: proj.tags || []
          }
        });
      }
    }

    // 6. Sync News Items
    if (Array.isArray(news)) {
      // One transaction, so a failed save cannot leave the news list empty.
      await prisma.$transaction([
        prisma.newsItem.deleteMany({}),
        prisma.newsItem.createMany({
          data: news.map((n) => ({
            id: n.id,
            title: n.title,
            date: n.date,
            category: n.category || 'Lab Update',
            summary: n.summary,
            link: n.link || null
          }))
        })
      ]);
    }

    // 7. Sync Patents
    if (sql && Array.isArray(body.patents)) {
      try {
        await sql`
          INSERT INTO lab_collections (collection_name, items, updated_at)
          VALUES ('patents', CAST(${JSON.stringify(body.patents)}::text AS jsonb), NOW())
          ON CONFLICT (collection_name)
          DO UPDATE SET items = CAST(${JSON.stringify(body.patents)}::text AS jsonb), updated_at = NOW();
        `;
      } catch (err) {
        console.warn('Could not sync patents to lab_collections:', err);
      }
    }

    // 8. Sync Gallery
    if (sql && Array.isArray(body.gallery)) {
      try {
        await sql`
          INSERT INTO lab_collections (collection_name, items, updated_at)
          VALUES ('gallery', CAST(${JSON.stringify(body.gallery)}::text AS jsonb), NOW())
          ON CONFLICT (collection_name)
          DO UPDATE SET items = CAST(${JSON.stringify(body.gallery)}::text AS jsonb), updated_at = NOW();
        `;
      } catch (err) {
        console.warn('Could not sync gallery to lab_collections:', err);
      }
    }

    // Purge cached Next.js pages so all devices get the fresh database content immediately
    revalidatePath('/', 'layout');

    return NextResponse.json({ success: true, message: 'Content synced to Prisma database globally', synced: true });
  } catch (error) {
    console.error('Failed to sync content to database:', error);
    return NextResponse.json({ error: 'Database sync failed' }, { status: 500 });
  }
}
