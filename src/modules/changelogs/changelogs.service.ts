import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { randomUUID } from "node:crypto";
import { Repository } from "typeorm";
import { CreateChangelogDto } from "./dto/create-changelog.dto";
import { UpdateChangelogDto } from "./dto/update-changelog.dto";
import {
  Changelog,
  ChangelogNote,
} from "../../database/entities/changelog.entity";
import { paginateQuery } from "../../shared/pagination/paginate-query";
import type { PaginatedResponse } from "../../shared/pagination/pagination.types";
import { applyQueryFilters } from "../../shared/query/query-filters";
import type { ChangelogListQueryDto } from "./dto/changelog-list-query.dto";

const SEEDED_CHANGELOGS: Array<{
  id: string;
  version: string;
  date: string;
  status: string;
  notes: ChangelogNote[];
}> = [
  {
    id: "4b3eff96-ee82-491d-aa95-5a9ac1b64ba0",
    version: "2.4.0",
    date: "2026-11-28",
    status: "published",
    notes: [
      {
        type: "added",
        description:
          "Introduced dark mode support across all dashboard views and settings panels.",
      },
      {
        type: "added",
        description: "Added CSV and JSON export options for analytics reports.",
      },
      {
        type: "improved",
        description:
          "Reduced initial page load time by 35% through asset bundling optimizations.",
      },
      {
        type: "fixed",
        description:
          "Resolved an issue where webhook notifications failed to retry after a 504 timeout.",
      },
    ],
  },
  {
    id: "4eb693d1-15f5-4e3a-810b-8a110970221f",
    version: "2.3.2",
    date: "2026-11-14",
    status: "published",
    notes: [
      {
        type: "fixed",
        description:
          "Fixed a race condition when updating user permissions simultaneously.",
      },
      {
        type: "fixed",
        description:
          "Corrected date formatting discrepancies for users in GMT/UTC timezones.",
      },
      {
        type: "security",
        description:
          "Updated session token rotation logic to invalidate stale refresh tokens immediately.",
      },
    ],
  },
  {
    id: "76cd99bc-2960-4993-874d-5176c662feeb",
    version: "2.3.0",
    date: "2026-10-30",
    status: "published",
    notes: [
      {
        type: "added",
        description:
          "Launched keyboard shortcuts modal (press '?' anywhere in the app to view).",
      },
      {
        type: "changed",
        description:
          "Redesigned the sidebar navigation to group workspace settings under a single menu.",
      },
      {
        type: "deprecated",
        description:
          "Legacy v1 REST API endpoints are now deprecated and will be removed in v3.0.",
      },
    ],
  },
  {
    id: "1bd286f4-2303-4d33-85d6-b21642e15e19",
    version: "2.2.1",
    date: "2026-10-12",
    status: "published",
    notes: [
      {
        type: "improved",
        description:
          "Enhanced search indexing accuracy for partial keyword matches.",
      },
      {
        type: "fixed",
        description:
          "Fixed mobile viewport overflow on the billing history table.",
      },
    ],
  },
];

@Injectable()
export class ChangelogsService implements OnModuleInit {
  private readonly logger = new Logger(ChangelogsService.name);

  constructor(
    @InjectRepository(Changelog)
    private readonly changelogs: Repository<Changelog>,
  ) {}

  async onModuleInit(): Promise<void> {
    for (const seed of SEEDED_CHANGELOGS) {
      const existing = await this.changelogs.findOne({
        where: { id: seed.id },
      });
      if (!existing) {
        await this.changelogs.save(this.changelogs.create(seed));
      }
    }

    this.logger.log(`Verified ${SEEDED_CHANGELOGS.length} seeded changelogs`);
  }

  async findAll(
    query: ChangelogListQueryDto,
  ): Promise<PaginatedResponse<Changelog>> {
    const builder = this.changelogs.createQueryBuilder("changelog");

    applyQueryFilters(builder, {
      search: query.search,
      searchableFields: [{ name: "changelog.version", type: "like" }],
      filters: [
        {
          field: { name: "changelog.status", type: "equal" },
          value: query.status,
        },
      ],
    });

    return paginateQuery(builder, query, {
      defaultOrderBy: "date",
      orderColumns: {
        date: "changelog.date",
        version: "changelog.version",
        status: "changelog.status",
      },
    });
  }

  async findOne(id: string): Promise<Changelog> {
    const changelog = await this.changelogs.findOne({ where: { id } });
    if (!changelog) throw new NotFoundException("Changelog not found");
    return changelog;
  }

  create(changelog: CreateChangelogDto): Promise<Changelog> {
    return this.changelogs.save(
      this.changelogs.create({ id: randomUUID(), ...changelog }),
    );
  }

  async update(id: string, changes: UpdateChangelogDto): Promise<Changelog> {
    const changelog = await this.changelogs.preload({ id, ...changes });
    if (!changelog) throw new NotFoundException("Changelog not found");
    return this.changelogs.save(changelog);
  }

  async remove(id: string): Promise<void> {
    const result = await this.changelogs.delete(id);
    if (!result.affected) throw new NotFoundException("Changelog not found");
  }
}
