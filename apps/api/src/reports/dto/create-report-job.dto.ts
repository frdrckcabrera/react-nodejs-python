import { IsIn, IsISO8601, IsOptional, IsString } from "class-validator";

export class CreateReportJobDto {
  @IsIn(["sales_summary", "outlet_performance", "product_mix"])
  reportType!: "sales_summary" | "outlet_performance" | "product_mix";

  @IsOptional()
  @IsISO8601({ strict: true })
  startDate?: string;

  @IsOptional()
  @IsISO8601({ strict: true })
  endDate?: string;

  @IsOptional()
  @IsString()
  regionCode?: string;
}

