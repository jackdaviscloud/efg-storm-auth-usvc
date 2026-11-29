import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { randomUUID } from "node:crypto";
import { Repository } from "typeorm";
import { ClientsService } from "../clients/clients.service";
import { Client } from "../../database/entities/client.entity";
import { CreateEventDto } from "./dto/create-event.dto";
import type { EventListQueryDto } from "./dto/event-list-query.dto";
import { UpdateEventDto } from "./dto/update-event.dto";
import { Event } from "../../database/entities/event.entity";
import { paginateQuery } from "../../shared/pagination/paginate-query";
import type { PaginatedResponse } from "../../shared/pagination/pagination.types";
import { applyQueryFilters } from "../../shared/query/query-filters";

const SEEDED_EVENTS = [
  {
    id: "cb162a40-d6e6-4815-9fa0-3d616f095aed",
    name: "DreamHack Fort Andre ",
    start_date: "Sat Dec 19 2026 12:25:46 GMT+0000 (Greenwich Mean Time)",
    end_date: "Thu May 20 2027 19:58:53 GMT+0100 (British Summer Time)",
    client_id: "a0ade7e7-c5bf-4ac6-ae76-17c6673bce7c",
  },
  {
    id: "d64bfdc0-14b0-4aa8-862c-86e2e1e78230",
    name: "Valorant Champions Kreigerside ",
    start_date: "Wed Dec 09 2026 21:54:25 GMT+0000 (Greenwich Mean Time)",
    end_date: "Thu Jun 10 2027 16:07:14 GMT+0100 (British Summer Time)",
    client_id: "6f83dad4-ca69-4ca3-99c2-3c574e7ded05",
  },
  {
    id: "619cba2c-cd12-452d-adff-af7b38405850",
    name: "MSI St. Clair Shores ",
    start_date: "Sat Dec 05 2026 06:52:00 GMT+0000 (Greenwich Mean Time)",
    end_date: "Sun Sep 12 2027 17:55:16 GMT+0100 (British Summer Time)",
    client_id: "1d51fd0f-f5b3-4133-bc0f-e5b267e0e596",
  },
  {
    id: "443cd052-cf31-45cd-b919-ff3b5217f756",
    name: "ESL Pro League Paradise ",
    start_date: "Wed Dec 09 2026 18:25:01 GMT+0000 (Greenwich Mean Time)",
    end_date: "Mon Jan 11 2027 00:49:38 GMT+0000 (Greenwich Mean Time)",
    client_id: "a0ade7e7-c5bf-4ac6-ae76-17c6673bce7c",
  },
  {
    id: "9699c325-397d-4646-a60e-e3820f58b456",
    name: "MSI Port Mozellburgh ",
    start_date: "Sun Dec 13 2026 08:07:41 GMT+0000 (Greenwich Mean Time)",
    end_date: "Sun Aug 08 2027 16:30:27 GMT+0100 (British Summer Time)",
    client_id: "4e0f66ae-ab7b-40e0-bc1c-903350cdb065",
  },
];

export interface EventResponse {
  id: string;
  name: string;
  start_date: Date;
  end_date: Date;
  client: Pick<Client, "id" | "name" | "type">;
  created_at: Date;
  updated_at: Date;
}

@Injectable()
export class EventsService implements OnModuleInit {
  private readonly logger = new Logger(EventsService.name);

  constructor(
    @InjectRepository(Event)
    private readonly events: Repository<Event>,
    private readonly clients: ClientsService,
  ) {}

  async onModuleInit(): Promise<void> {
    for (const seed of SEEDED_EVENTS) {
      const existing = await this.events.findOne({ where: { id: seed.id } });
      if (existing) continue;

      const client = await this.clients.findEntity(seed.client_id);
      await this.events.save(
        this.events.create({
          id: seed.id,
          name: seed.name,
          startDate: new Date(seed.start_date),
          endDate: new Date(seed.end_date),
          client,
        }),
      );
    }

    this.logger.log(`Verified ${SEEDED_EVENTS.length} seeded events`);
  }

  async findAll(
    query: EventListQueryDto,
  ): Promise<PaginatedResponse<EventResponse>> {
    const builder = this.events
      .createQueryBuilder("event")
      .leftJoinAndSelect("event.client", "client");

    applyQueryFilters(builder, {
      search: query.search,
      searchableFields: [{ name: "event.name", type: "like" }],
      filters: [
        { field: { name: "client.id", type: "equal" }, value: query.client_id },
      ],
    });

    const result = await paginateQuery(builder, query, {
      defaultOrderBy: "start_date",
      orderColumns: {
        name: "event.name",
        start_date: "event.startDate",
        end_date: "event.endDate",
      },
    });

    return { ...result, data: result.data.map((event) => this.toResponse(event)) };
  }

  async findOne(id: string): Promise<EventResponse> {
    return this.toResponse(await this.getEntity(id));
  }

  async create(input: CreateEventDto): Promise<EventResponse> {
    const client = await this.clients.findEntity(input.client_id);
    const event = await this.events.save(
      this.events.create({
        id: randomUUID(),
        name: input.name,
        startDate: new Date(input.start_date),
        endDate: new Date(input.end_date),
        client,
      }),
    );
    return this.toResponse(event);
  }

  async update(id: string, input: UpdateEventDto): Promise<EventResponse> {
    const existing = await this.getEntity(id);
    const client = input.client_id
      ? await this.clients.findEntity(input.client_id)
      : existing.client;
    const event = await this.events.save(
      this.events.create({
        ...existing,
        name: input.name ?? existing.name,
        startDate: input.start_date
          ? new Date(input.start_date)
          : existing.startDate,
        endDate: input.end_date ? new Date(input.end_date) : existing.endDate,
        client,
      }),
    );
    return this.toResponse(event);
  }

  async remove(id: string): Promise<void> {
    await this.events.remove(await this.getEntity(id));
  }

  private async getEntity(id: string): Promise<Event> {
    const event = await this.events.findOne({ where: { id } });
    if (!event) throw new NotFoundException("Event not found");
    return event;
  }

  private toResponse(event: Event): EventResponse {
    return {
      id: event.id,
      name: event.name,
      start_date: event.startDate,
      end_date: event.endDate,
      client: {
        id: event.client.id,
        name: event.client.name,
        type: event.client.type,
      },
      created_at: event.createdAt,
      updated_at: event.updatedAt,
    };
  }
}
