import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from 'src/auth/strategy';
import { Roles, RolesGuard } from 'src/guards';
import { AdminService, UserFilters } from './admin.service';

const int = (value: string | undefined, fallback: number, min: number, max: number) => {
    const n = Number.parseInt(value ?? '', 10);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

const pageOf = (q: Record<string, string | undefined>) => ({ page: int(q.page, 1, 1, 100_000), pageSize: int(q.pageSize, 20, 1, 100) });

const filtersOf = (q: Record<string, string | undefined>): UserFilters => ({
    search: q.search,
    course: q.course || undefined,
    year: q.year ? int(q.year, 0, 1900, 2100) || undefined : undefined,
    status: q.status === 'complete' || q.status === 'incomplete' ? q.status : undefined,
    food: q.food || undefined,
    sort: q.sort === 'oldest' || q.sort === 'name' ? q.sort : 'newest',
});

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.STAFF, Role.SUPERUSER)
@Controller('admin')
export class AdminController {
    constructor(private readonly admin: AdminService) {}

    @Get('summary')
    summary() {
        return this.admin.summary();
    }

    @Get('users')
    users(@Query() q: Record<string, string | undefined>) {
        return this.admin.users(filtersOf(q), pageOf(q));
    }

    @Get('users/export')
    usersExport(@Query() q: Record<string, string | undefined>) {
        return this.admin.usersForExport(filtersOf(q));
    }

    @Get('events')
    events(@Query('search') search?: string) {
        return this.admin.events(search);
    }

    @Get('events/:id/participants')
    participants(@Param('id') id: string, @Query() q: Record<string, string | undefined>) {
        return this.admin.participants(id, q.search, pageOf(q));
    }

    @Get('events/:id/participants/export')
    participantsExport(@Param('id') id: string, @Query('search') search?: string) {
        return this.admin.participantsForExport(id, search);
    }

    @Get('songs')
    songs(@Query() q: Record<string, string | undefined>) {
        return q.view === 'all' ? this.admin.songs(q.search, pageOf(q)) : this.admin.songsGrouped(q.search, pageOf(q));
    }

    @Get('songs/export')
    songsExport(@Query('search') search?: string) {
        return this.admin.songsForExport(search);
    }

    @Get('export')
    exportEverything() {
        return this.admin.exportEverything();
    }
}
