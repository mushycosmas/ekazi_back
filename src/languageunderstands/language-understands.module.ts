 import {
 Module,
} from '@nestjs/common';
import {TypeOrmModule,} from '@nestjs/typeorm';

import { LanguageUnderstands } from 'src/entities/language-understands.entity';
import {LanguageUnderstandsService,} from './language-understands.service';
import {LanguageUnderstandsController,} from './language-understands.controller';
import { Users } from 'src/entities/users.entity';
import { PersonalAccessToken } from 'src/entities/personal-access-token.entity';

@Module({

imports:[
 TypeOrmModule.forFeature([
   LanguageUnderstands,
   Users,
   PersonalAccessToken,
 ]),
],


controllers:[
 LanguageUnderstandsController,
],

providers:[
 LanguageUnderstandsService,
],


exports:[
 LanguageUnderstandsService,
],


})
export class LanguageUnderstandsModule {}