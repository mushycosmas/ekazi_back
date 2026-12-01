import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ApplicantFile } from "src/entities/applicant-file.entity";
import { ApplicantFileController } from "./applicant-file.controller";
import { ApplicantFileService } from "./applicant-file.service";

 @Module({
    imports: [
        TypeOrmModule.forFeature([
            ApplicantFile,
        ]),
    ],
    controllers: [
        ApplicantFileController,
    ],
    providers: [
        ApplicantFileService,
    ],
    exports: [
        ApplicantFileService,
    ],
})
export class ApplicantFileModule {}