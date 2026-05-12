import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { OutletsService } from "./outlets.service";

@Controller("outlets")
@UseGuards(AuthGuard)
export class OutletsController {
  constructor(private readonly outletsService: OutletsService) {}

  @Get()
  list(@Query() query: Record<string, unknown>) {
    return this.outletsService.list(query);
  }
}

