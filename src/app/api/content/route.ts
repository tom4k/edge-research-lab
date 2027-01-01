import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { ContentConflictError, writeCollection, writeContent } from '@/lib/contentStore';
import { DEFAULT_THEME } from '@/lib/theme';
import { getLabData } from '@/lib/getLabData';
import { requireAdmin, requireUser } from '@/lib/requireAdmin';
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

export async function GET(request: Request) {
  // Only admins get the people who are hidden from the website. A Lab Member gets their own entry.
  const user = request.headers.get('cookie') ? (await requireUser(request)).user : undefined;
  const data = await getLabData({
    includeHidden: user?.role === 'admin' || user?.role === 'superadmin',
    ownPersonId: user?.personId ?? ''
  });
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

    // Everything is saved together or not at all.
    const { version } = await writeContent(async (tx) => {
      // 1. Update Lab Settings
      if (settings) {
        await tx.labSetting.upsert({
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
        await tx.researchArea.deleteMany({});
        for (const item of research) {
          await tx.researchArea.create({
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
        await writeCollection(tx, 'people_order', people.map((p) => p.id));

        const incomingPersonIds = people.map((p) => p.id);
        await tx.person.deleteMany({
          // A page that never received the hidden people must not delete them.
          where: { id: { notIn: incomingPersonIds }, ...(body.includesHidden ? {} : { hidden: false }) }
        });
        for (const p of people) {
          await tx.person.upsert({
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
              linkedin: p.linkedin || '',
              hidden: p.hidden ?? false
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
              linkedin: p.linkedin || '',
              hidden: p.hidden ?? false
            }
          });
        }
      }

      // 4. Sync Publications
      if (Array.isArray(publications)) {
        const incomingPubIds = publications.map((pub) => pub.id);
        await tx.publication.deleteMany({
          where: { id: { notIn: incomingPubIds } }
        });

        // createMany skips rows that already exist, so edits to those are written separately.
        const existingPubs = await tx.publication.findMany();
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
        for (const { id, data } of changedPubs) {
          await tx.publication.update({ where: { id }, data });
        }

        if (publications.length > 0) {
          for (let i = 0; i < publications.length; i += 50) {
            const chunk = publications.slice(i, i + 50);
            await tx.publication.createMany({
              data: chunk.map((pub) => ({ id: pub.id, ...toPublicationRow(pub) })),
              skipDuplicates: true
            });
          }
        }
      }

      // 5. Sync Projects
      if (Array.isArray(projects)) {
        // The list is ordered by when each project was added, last added first, so keep those times.
        const addedAt = new Map(
          (await tx.project.findMany({ select: { id: true, createdAt: true } })).map((p) => [p.id, p.createdAt])
        );
        const now = Date.now();
        await tx.project.deleteMany({});
        for (const [index, proj] of projects.entries()) {
          await tx.project.create({
            data: {
              id: proj.id,
              title: proj.title,
              summary: proj.summary || '',
              status: proj.status || 'Ongoing',
              lead: proj.lead,
              funding: proj.funding || '',
              fundingAmount: proj.fundingAmount || '',
              start: proj.start,
              end: proj.end,
              tags: proj.tags || [],
              personId: proj.personId || null,
              createdAt: addedAt.get(proj.id) ?? new Date(now - index)
            }
          });
        }
      }

      // 6. Sync News Items
      if (Array.isArray(news)) {
        await tx.newsItem.deleteMany({});
        await tx.newsItem.createMany({
          data: news.map((n) => ({
            id: n.id,
            title: n.title,
            date: n.date,
            category: n.category || 'Lab Update',
            summary: n.summary,
            link: n.link || null
          }))
        });
      }

      // 7. Sync Patents
      if (Array.isArray(body.patents)) await writeCollection(tx, 'patents', body.patents);

      // 8. Sync Gallery
      if (Array.isArray(body.gallery)) await writeCollection(tx, 'gallery', body.gallery);
    }, { version: body.version });

    // Purge cached Next.js pages so all devices get the fresh database content immediately
    revalidatePath('/', 'layout');

    return NextResponse.json({ success: true, message: 'Content synced to Prisma database globally', synced: true, version });
  } catch (error) {
    if (error instanceof ContentConflictError) {
      return NextResponse.json({ error: 'Someone else changed the content', conflict: true }, { status: 409 });
    }
    console.error('Failed to sync content to database:', error);
    return NextResponse.json({ error: 'Database sync failed' }, { status: 500 });
  }
}
