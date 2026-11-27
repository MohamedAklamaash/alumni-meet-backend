import { Injectable, NotFoundException } from '@nestjs/common';
import { Course, FoodPreference, Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

const EXPORT_CAP = 50_000;

export type Page = { page: number; pageSize: number };

export type UserFilters = {
    search?: string;
    course?: string;
    year?: number;
    status?: 'complete' | 'incomplete';
    food?: string;
    sort?: 'newest' | 'oldest' | 'name';
};

const paged = <T>(items: T[], total: number, { page, pageSize }: Page) => ({
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
});

const userSelect = {
    id: true,
    email: true,
    createdAt: true,
    isCompleted: true,
    foodPreference: true,
    profile: {
        select: {
            name: true,
            gender: true,
            rollNumber: true,
            phoneNumber: true,
            designation: true,
            graduationYear: true,
            address: true,
            course: true,
        },
    },
} satisfies Prisma.UserSelect;

@Injectable()
export class AdminService {
    constructor(private readonly prisma: PrismaService) {}

    private userWhere(f: UserFilters): Prisma.UserWhereInput {
        const search = f.search?.trim();
        const profile: Prisma.ProfileWhereInput = {};
        if (f.course && f.course in Course) profile.course = f.course as Course;
        if (f.year) profile.graduationYear = f.year;

        return {
            role: 'USER',
            ...(f.status ? { isCompleted: f.status === 'complete' } : {}),
            ...(f.food && f.food in FoodPreference ? { foodPreference: f.food as FoodPreference } : {}),
            ...(Object.keys(profile).length ? { profile: { is: profile } } : {}),
            ...(search
                ? {
                      OR: [
                          { email: { contains: search, mode: 'insensitive' } },
                          ...(['name', 'rollNumber', 'phoneNumber', 'designation', 'address'] as const).map((field) => ({
                              profile: { is: { [field]: { contains: search, mode: 'insensitive' } } },
                          })),
                      ],
                  }
                : {}),
        };
    }

    private userOrder(sort: UserFilters['sort']): Prisma.UserOrderByWithRelationInput {
        if (sort === 'oldest') return { createdAt: 'asc' };
        if (sort === 'name') return { profile: { name: 'asc' } };
        return { createdAt: 'desc' };
    }

    async users(f: UserFilters, p: Page) {
        const where = this.userWhere(f);
        const [items, total] = await this.prisma.$transaction([
            this.prisma.user.findMany({ where, select: userSelect, orderBy: this.userOrder(f.sort), skip: (p.page - 1) * p.pageSize, take: p.pageSize }),
            this.prisma.user.count({ where }),
        ]);
        return paged(items, total, p);
    }

    async usersForExport(f: UserFilters) {
        const where = this.userWhere(f);
        const items = await this.prisma.user.findMany({ where, select: userSelect, orderBy: this.userOrder(f.sort), take: EXPORT_CAP });
        return { items, total: items.length };
    }

    async summary() {
        const [users, completed, registrations, food, gender, years, courses] = await Promise.all([
            this.prisma.user.count({ where: { role: 'USER' } }),
            this.prisma.user.count({ where: { role: 'USER', isCompleted: true } }),
            this.prisma.userActivity.count(),
            this.prisma.user.groupBy({ by: ['foodPreference'], where: { role: 'USER' }, _count: { _all: true } }),
            this.prisma.profile.groupBy({ by: ['gender'], where: { user: { role: 'USER' } }, _count: { _all: true } }),
            this.prisma.profile.groupBy({ by: ['graduationYear'], where: { user: { role: 'USER' } }, _count: { _all: true } }),
            this.prisma.profile.groupBy({ by: ['course'], where: { user: { role: 'USER' } }, _count: { _all: true } }),
        ]);
        const tally = <R extends { _count: { _all: number } }>(rows: R[], pick: (row: R) => boolean) => rows.find(pick)?._count._all ?? 0;
        return {
            users,
            profilesCompleted: completed,
            registrations,
            food: {
                veg: tally(food, (r) => r.foodPreference === 'Veg'),
                nonVeg: tally(food, (r) => r.foodPreference === 'NonVeg'),
                unspecified: tally(food, (r) => r.foodPreference === null),
            },
            gender: {
                male: tally(gender, (r) => r.gender === 'Male'),
                female: tally(gender, (r) => r.gender === 'Female'),
                preferNotToSay: tally(gender, (r) => r.gender === 'PreferNotToSay'),
                unspecified: tally(gender, (r) => r.gender === null),
            },
            graduationYears: years
                .map((y) => ({ year: y.graduationYear, count: y._count._all }))
                .sort((a, b) => (a.year ?? 0) - (b.year ?? 0)),
            courses: courses.map((c) => ({ course: c.course, count: c._count._all })).sort((a, b) => b.count - a.count),
        };
    }

    async events(search?: string) {
        const q = search?.trim();
        const events = await this.prisma.activity.findMany({
            where: q ? { OR: [{ eventName: { contains: q, mode: 'insensitive' } }, { about: { contains: q, mode: 'insensitive' } }] } : {},
            orderBy: { createdAt: 'asc' },
            include: { _count: { select: { userActivities: true } } },
        });
        return events.map(({ _count, ...event }) => ({ ...event, participantCount: _count.userActivities }));
    }

    private participantWhere(eventId: string, search?: string): Prisma.UserActivityWhereInput {
        const q = search?.trim();
        return {
            eventId,
            ...(q
                ? {
                      OR: [
                          { songPreference: { contains: q, mode: 'insensitive' } },
                          { user: { email: { contains: q, mode: 'insensitive' } } },
                          ...(['name', 'rollNumber', 'phoneNumber'] as const).map((field) => ({
                              user: { profile: { is: { [field]: { contains: q, mode: 'insensitive' } } } },
                          })),
                      ],
                  }
                : {}),
        };
    }

    private participantSelect = {
        id: true,
        createdAt: true,
        songPreference: true,
        user: { select: { email: true, profile: { select: { name: true, rollNumber: true, phoneNumber: true } } } },
    } satisfies Prisma.UserActivitySelect;

    async participants(eventId: string, search: string | undefined, p: Page) {
        const event = await this.prisma.activity.findUnique({ where: { id: eventId }, select: { id: true, eventName: true, askSongPreference: true } });
        if (!event) throw new NotFoundException('Event not found');
        const where = this.participantWhere(eventId, search);
        const [items, total] = await this.prisma.$transaction([
            this.prisma.userActivity.findMany({ where, select: this.participantSelect, orderBy: { createdAt: 'desc' }, skip: (p.page - 1) * p.pageSize, take: p.pageSize }),
            this.prisma.userActivity.count({ where }),
        ]);
        return { event, ...paged(items, total, p) };
    }

    async participantsForExport(eventId: string, search?: string) {
        const event = await this.prisma.activity.findUnique({ where: { id: eventId }, select: { id: true, eventName: true, askSongPreference: true } });
        if (!event) throw new NotFoundException('Event not found');
        const items = await this.prisma.userActivity.findMany({ where: this.participantWhere(eventId, search), select: this.participantSelect, orderBy: { createdAt: 'desc' }, take: EXPORT_CAP });
        return { event, items, total: items.length };
    }

    private songWhere(search?: string): Prisma.UserActivityWhereInput {
        const q = search?.trim();
        return {
            songPreference: { not: null },
            NOT: { songPreference: '' },
            ...(q
                ? {
                      OR: [
                          { songPreference: { contains: q, mode: 'insensitive' } },
                          { event: { eventName: { contains: q, mode: 'insensitive' } } },
                          { user: { email: { contains: q, mode: 'insensitive' } } },
                          { user: { profile: { is: { name: { contains: q, mode: 'insensitive' } } } } },
                      ],
                  }
                : {}),
        };
    }

    private songSelect = {
        id: true,
        createdAt: true,
        songPreference: true,
        event: { select: { eventName: true } },
        user: { select: { email: true, profile: { select: { name: true, rollNumber: true, phoneNumber: true } } } },
    } satisfies Prisma.UserActivitySelect;

    async songs(search: string | undefined, p: Page) {
        const where = this.songWhere(search);
        const [items, total] = await this.prisma.$transaction([
            this.prisma.userActivity.findMany({ where, select: this.songSelect, orderBy: { createdAt: 'desc' }, skip: (p.page - 1) * p.pageSize, take: p.pageSize }),
            this.prisma.userActivity.count({ where }),
        ]);
        return paged(items, total, p);
    }

    async songsGrouped(search: string | undefined, p: Page) {
        const rows = await this.prisma.userActivity.findMany({ where: this.songWhere(search), select: this.songSelect, orderBy: { createdAt: 'desc' }, take: EXPORT_CAP });
        const groups = new Map<string, { song: string; count: number; events: Set<string>; people: string[] }>();
        for (const r of rows) {
            const song = (r.songPreference ?? '').trim();
            const key = song.toLowerCase();
            const g = groups.get(key) ?? { song, count: 0, events: new Set<string>(), people: [] };
            g.count += 1;
            g.events.add(r.event.eventName);
            g.people.push(r.user.profile?.name ?? r.user.email);
            groups.set(key, g);
        }
        const all = [...groups.values()]
            .sort((a, b) => b.count - a.count || a.song.localeCompare(b.song))
            .map((g) => ({ song: g.song, count: g.count, events: [...g.events], people: g.people }));
        const start = (p.page - 1) * p.pageSize;
        return paged(all.slice(start, start + p.pageSize), all.length, p);
    }

    async songsForExport(search?: string) {
        const items = await this.prisma.userActivity.findMany({ where: this.songWhere(search), select: this.songSelect, orderBy: { createdAt: 'desc' }, take: EXPORT_CAP });
        return { items, total: items.length };
    }

    async exportEverything() {
        const [summary, alumni, events, participants, songs] = await Promise.all([
            this.summary(),
            this.usersForExport({ sort: 'name' }),
            this.events(),
            this.prisma.userActivity.findMany({
                select: { ...this.participantSelect, event: { select: { eventName: true } } },
                orderBy: [{ eventId: 'asc' }, { createdAt: 'asc' }],
                take: EXPORT_CAP,
            }),
            this.songsForExport(),
        ]);
        return { summary, alumni: alumni.items, events, participants, songs: songs.items };
    }
}
