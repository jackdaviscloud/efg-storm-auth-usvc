import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { randomUUID } from "node:crypto";
import { Repository } from "typeorm";
import { Client } from "../../database/entities/client.entity";
import { ClientBranding } from "../../database/entities/client-branding.entity";
import type { Event } from "../../database/entities/event.entity";
import { paginateQuery } from "../../shared/pagination/paginate-query";
import type { PaginatedResponse } from "../../shared/pagination/pagination.types";
import { applyQueryFilters } from "../../shared/query/query-filters";
import { CreateClientDto } from "./dto/create-client.dto";
import type { ClientListQueryDto } from "./dto/client-list-query.dto";
import { UpdateClientDto } from "./dto/update-client.dto";

const SEEDED_CLIENTS = [
  {
    id: "6f83dad4-ca69-4ca3-99c2-3c574e7ded05",
    name: "Premier League",
    type: "League",
    branding: {
      id: "premier-league",
      name: "Premier League",
      eventTitle: "ePremier League Finals",
      subtitle: "Official Broadcast & Tournament Portal",
      headerBg: "#37003c",
      headerText: "#ffffff",
      headerMutedText: "#d1c4e9",
      headerBorder: "#4a148c",
      accentColor: "#00ff85",
      accentContrastText: "#37003c",
      secondaryAccent: "#ff2882",
      secondaryAccentContrastText: "#ffffff",
      pageBg: "#f4f5f7",
      logo:
        "https://resources.premierleague.pulselive.com/photo-resources/2018/10/04/1b1a09c8-30cb-4ebe-ad5d-9407cb8c080c/epl-Logo-v3.jpg?width=1440",
    },
  },
  {
    id: "4e0f66ae-ab7b-40e0-bc1c-903350cdb065",
    name: "Formula 1",
    type: "Motorsport",
    branding: {
      id: "formula-1",
      name: "Formula 1",
      eventTitle: "F1 Sim Racing World Championship",
      subtitle: "Live Telemetry & Race Control",
      headerBg: "#15151e",
      headerText: "#ffffff",
      headerMutedText: "#9e9ea6",
      headerBorder: "#38383f",
      accentColor: "#e10600",
      accentContrastText: "#ffffff",
      secondaryAccent: "#ffffff",
      secondaryAccentContrastText: "#15151e",
      pageBg: "#f7f4f1",
      logo: "https://picsum.photos/seed/14OS8vWVhn/640/480?grayscale&blur=5",
    },
  },
  {
    id: "a0ade7e7-c5bf-4ac6-ae76-17c6673bce7c",
    name: "EA",
    type: "Publisher",
    branding: {
      id: "ea-sports",
      name: "EA Sports",
      eventTitle: "EA SPORTS FC Pro Open",
      subtitle: "Global Esports Circuit",
      headerBg: "#0d1015",
      headerText: "#ffffff",
      headerMutedText: "#8a93a2",
      headerBorder: "#1f2633",
      accentColor: "#ff4747",
      accentContrastText: "#ffffff",
      secondaryAccent: "#1ed760",
      secondaryAccentContrastText: "#0d1015",
      pageBg: "#f0f2f5",
      logo: "https://picsum.photos/seed/6OwWfCw4/640/480?grayscale&blur=4",
    },
  },
  {
    id: "1d51fd0f-f5b3-4133-bc0f-e5b267e0e596",
    name: "Internal",
    type: "Internal",
    branding: {
      id: "efg-internal",
      name: "EFG Internal",
      eventTitle: "EFG Storm Production Event",
      subtitle: "Internal Operations & Testing",
      headerBg: "#111827",
      headerText: "#f9fafb",
      headerMutedText: "#9ca3af",
      headerBorder: "#374151",
      accentColor: "#3b82f6",
      accentContrastText: "#ffffff",
      secondaryAccent: "#f59e0b",
      secondaryAccentContrastText: "#111827",
      pageBg: "#f3f4f6",
      logo: "https://picsum.photos/seed/WBSGTjoLc/640/480?grayscale&blur=4",
    },
  },
] satisfies Array<{
  id: string;
  name: string;
  type: string;
  branding: Omit<ClientBranding, "client">;
}>;

export interface ClientEventResponse {
  id: string;
  name: string;
  start_date: Date;
  end_date: Date;
  created_at: Date;
  updated_at: Date;
}

export interface ClientDetailsResponse {
  id: string;
  name: string;
  type: string;
  branding: ClientBranding;
  events: ClientEventResponse[];
}

@Injectable()
export class ClientsService implements OnModuleInit {
  private readonly logger = new Logger(ClientsService.name);

  constructor(
    @InjectRepository(Client)
    private readonly clients: Repository<Client>,
  ) {}

  async onModuleInit(): Promise<void> {
    for (const seed of SEEDED_CLIENTS) {
      const existing = await this.clients.findOne({ where: { id: seed.id } });
      if (!existing) await this.clients.save(this.clients.create(seed));
    }

    this.logger.log(`Verified ${SEEDED_CLIENTS.length} seeded clients`);
  }

  async findAll(
    query: ClientListQueryDto,
  ): Promise<PaginatedResponse<Client>> {
    const builder = this.clients
      .createQueryBuilder("client")
      .leftJoinAndSelect("client.branding", "branding");

    applyQueryFilters(builder, {
      search: query.search,
      searchableFields: [
        { name: "client.name", type: "like" },
        { name: "client.type", type: "like" },
      ],
      filters: [
        { field: { name: "client.type", type: "equal" }, value: query.type },
      ],
    });

    return paginateQuery(builder, query, {
      defaultOrderBy: "name",
      orderColumns: {
        name: "client.name",
        type: "client.type",
      },
    });
  }

  async findOne(id: string): Promise<ClientDetailsResponse> {
    const client = await this.clients.findOne({
      where: { id },
      relations: { events: true },
    });
    if (!client) throw new NotFoundException("Client not found");
    return {
      id: client.id,
      name: client.name,
      type: client.type,
      branding: client.branding,
      events: client.events.map((event: Event) => ({
        id: event.id,
        name: event.name,
        start_date: event.startDate,
        end_date: event.endDate,
        created_at: event.createdAt,
        updated_at: event.updatedAt,
      })),
    };
  }

  async findEntity(id: string): Promise<Client> {
    const client = await this.clients.findOne({ where: { id } });
    if (!client) throw new NotFoundException("Client not found");
    return client;
  }

  create(client: CreateClientDto): Promise<Client> {
    return this.clients.save(
      this.clients.create({ id: randomUUID(), ...client }),
    );
  }

  async update(id: string, changes: UpdateClientDto): Promise<Client> {
    const client = await this.clients.preload({ id, ...changes });
    if (!client) throw new NotFoundException("Client not found");
    return this.clients.save(client);
  }

  async remove(id: string): Promise<void> {
    await this.clients.remove(await this.findEntity(id));
  }
}
