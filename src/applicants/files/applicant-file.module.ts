import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ApplicantFile } from "src/entities/applicant-file.entity";
import { ApplicantFileController } from "./applicant-file.controller";
import { ApplicantFileService } from "./applicant-file.service";
import { Users } from "src/entities/users.entity";
import { PersonalAccessToken } from "src/entities/personal-access-token.entity";

 @Module({
    imports: [
        TypeOrmModule.forFeature([
            ApplicantFile,
            Users,
            PersonalAccessToken,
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