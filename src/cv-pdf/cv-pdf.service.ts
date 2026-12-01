import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

import sanitize from '../utils/sanitize';
import { CvPdf } from 'src/entities/cv-pdf.entity';
import { CreateCoverLetterPdfDto } from './dto/create-cover-letter-pdf.dto';
import { CoverLetterPdf } from 'src/entities/cover-letter-pdf.entity';
import { template } from 'handlebars';
import { Applicants } from 'src/entities/applicants/applicants.entity';

export interface CreateCvPdfInput {
    template: string;
    name: string;
    applicantId: number;
}

@Injectable()
export class CvPdfService {

    constructor(
        @InjectRepository(CvPdf)
        private readonly cvPdfRepository: Repository<CvPdf>,

           @InjectRepository(Applicants)
        private readonly applicantsRepository: Repository<Applicants>,

        @InjectRepository(CoverLetterPdf)
        private readonly coverLetterPdfRepository: Repository<CoverLetterPdf>,


    ) { }

async downloadCvPdfByUser(userId: number) {

    // 1. Find applicant belonging to logged-in user
    const applicant = await this.applicantsRepository.findOne({
        where: {
            user_id: userId,
        },
    });

    if (!applicant) {
        throw new NotFoundException(
            'Applicant profile not found for this user',
        );
    }

    // 2. Find latest CV belonging to applicant
    const cv = await this.cvPdfRepository.findOne({
        where: {
            applicant_id: applicant.id,
        },
        order: {
            id: 'DESC',
        },
    });

    if (!cv) {
        throw new NotFoundException(
            'CV PDF not found for this applicant',
        );
    }

    // 3. Verify physical file exists
    if (!fs.existsSync(cv.file_path)) {
        throw new NotFoundException(
            'CV PDF file does not exist on server',
        );
    }

    // 4. Return metadata
    return {
        success: true,
        message: 'CV PDF found successfully',
        data: {
            id: cv.id,
            applicant_id: cv.applicant_id,
            file_name: cv.file_name,
            file_url: cv.file_url,
            mime_type: cv.mime_type,
            file_size: cv.file_size,
            template_name: cv.template,
        },
    };
}

 async downloadCoverLetterPdfByUser(userId: number) {

    // 1. Find applicant belonging to logged-in user
    const applicant = await this.applicantsRepository.findOne({
        where: {
            user_id: userId,
        },
    });

    if (!applicant) {
        throw new NotFoundException(
            'Applicant profile not found for this user',
        );
    }

    // 2. Find latest cover letter
    const coverLetter =
        await this.coverLetterPdfRepository.findOne({
            where: {
                applicant_id: applicant.id,
            },
            order: {
                id: 'DESC',
            },
        });

    if (!coverLetter) {
        throw new NotFoundException(
            'Cover Letter PDF not found for this applicant',
        );
    }

    // 3. Verify physical file
    if (!fs.existsSync(coverLetter.file_path)) {
        throw new NotFoundException(
            'Cover Letter PDF file does not exist on server',
        );
    }

    // 4. Return metadata
    return {
        success: true,
        message: 'Cover Letter PDF found successfully',
        data: {
            id: coverLetter.id,
            applicant_id: coverLetter.applicant_id,
            file_name: coverLetter.file_name,
            file_url: coverLetter.file_url,
            mime_type: coverLetter.mime_type,
            file_size: coverLetter.file_size,
            template_name: coverLetter.template,
        },
    };
}

    async createPdf({
        template,
        name,
        applicantId,
        watermark = true,
        logoBase64 = '',
        watermarkBase64 = '',
    }: CreateCvPdfInput & {
        watermark?: boolean;
        logoBase64?: string;
        watermarkBase64?: string;
    }) {
        if (!template || !name || !applicantId) {
            throw new Error(
                'Missing template, name, or applicantId',
            );
        }

        const browser = await chromium.launch({
            headless: true,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
            ],
        });

        let page;

        try {
            page = await browser.newPage();

            /**
             * --------------------------------------------------
             * Browser logs
             * --------------------------------------------------
             */

            page.on('console', (message) => {
                console.log(
                    `[CV BROWSER ${message.type()}]`,
                    message.text(),
                );
            });

            page.on('pageerror', (error) => {
                console.error(
                    '[CV PAGE ERROR]',
                    error,
                );
            });

            page.on('requestfailed', (request) => {
                console.error(
                    '[CV REQUEST FAILED]',
                    request.url(),
                    request.failure()?.errorText,
                );
            });

            /**
             * --------------------------------------------------
             * Applicant ID
             * --------------------------------------------------
             */

            await page.addInitScript(
                (id: number) => {
                    localStorage.setItem(
                        'applicantId',
                        String(id),
                    );
                },
                applicantId,
            );

            /**
             * --------------------------------------------------
             * Watermark CSS
             * --------------------------------------------------
             */

            const watermarkStyle =
                watermark && watermarkBase64
                    ? `
                    body::after {
                        content: "";
                        position: fixed;
                        top: 50%;
                        left: 50%;
                        transform: translate(-50%, -50%);
                        width: 1200px;
                        height: 100%;
                        background-image: url("${watermarkBase64}");
                        background-repeat: no-repeat;
                        background-size: contain;
                        background-position: center;
                        opacity: 0.07;
                        pointer-events: none;
                        z-index: 9999;
                    }
                `
                    : watermark
                        ? `
                        body::after {
                            content: "ekazi.co.tz";
                            position: fixed;
                            top: 50%;
                            left: 50%;
                            transform: translate(-50%, -50%);
                            font-size: 72px;
                            font-weight: 700;
                            color: #000;
                            opacity: 0.06;
                            pointer-events: none;
                            z-index: 9999;
                            white-space: nowrap;
                            font-family: Helvetica Neue, Arial, sans-serif;
                        }
                    `
                        : '';

            /**
             * --------------------------------------------------
             * File name
             * --------------------------------------------------
             */

            const sanitizedName = sanitize(name);

            const fileName =
                `${sanitizedName}_cv_${Date.now()}.pdf`;

            /**
             * --------------------------------------------------
             * PDF directory
             * --------------------------------------------------
             */

            const fileDir = path.join(
                process.cwd(),
                'uploads',
                'files',
            );

            if (!fs.existsSync(fileDir)) {
                fs.mkdirSync(fileDir, {
                    recursive: true,
                });
            }

            const filePath = path.join(
                fileDir,
                fileName,
            );

            /**
             * --------------------------------------------------
             * Render complete CV HTML
             * --------------------------------------------------
             *
             * template = complete HTML received
             * from frontend.
             */

            await page.setContent(
                `
            <!DOCTYPE html>

            <html>
                <head>

                    <meta charset="utf-8" />

                    <style>

                        * {
                            box-sizing: border-box;
                            margin: 0;
                            padding: 0;
                        }

                        body {
                            font-family: sans-serif;
                            background: #fff;
                        }

                        ${watermarkStyle}

                        /* Prevent content splitting */
                        p,
                        li,
                        h1,
                        h2,
                        h3,
                        h4 {
                            break-inside: avoid;
                            page-break-inside: avoid;
                        }

                        .experience-item,
                        .education-item,
                        .referee-item,
                        .cv-section {
                            break-inside: avoid;
                            page-break-inside: avoid;
                        }

                        h2,
                        h3,
                        h4 {
                            break-after: avoid;
                            page-break-after: avoid;
                        }

                    </style>

                </head>

                <body>

                    ${template}

                </body>

            </html>
            `,
                {
                    waitUntil: 'domcontentloaded',
                },
            );

            /**
             * --------------------------------------------------
             * Allow rendering
             * --------------------------------------------------
             */

            await page.waitForTimeout(1000);

            /**
             * --------------------------------------------------
             * Wait for images
             * --------------------------------------------------
             */

            await page.evaluate(async () => {

                const images =
                    Array.from(document.images);

                await Promise.all(
                    images.map((image) => {

                        if (image.complete) {
                            return Promise.resolve();
                        }

                        return new Promise<void>(
                            (resolve) => {

                                image.addEventListener(
                                    'load',
                                    () => resolve(),
                                    { once: true },
                                );

                                image.addEventListener(
                                    'error',
                                    () => resolve(),
                                    { once: true },
                                );

                            },
                        );

                    }),
                );

            });

            /**
             * --------------------------------------------------
             * Validate rendered CV
             * --------------------------------------------------
             */

            const bodyText =
                await page.locator('body').innerText();

            console.log(
                'CV HTML length:',
                template.length,
            );

            console.log(
                'Rendered CV body length:',
                bodyText.length,
            );

            if (!bodyText.trim()) {
                throw new Error(
                    'CV HTML template rendered empty content',
                );
            }

            /**
             * --------------------------------------------------
             * Print media
             * --------------------------------------------------
             *
             * Same behavior as old CV Builder.
             */

            await page.emulateMedia({
                media: 'print',
            });

            /**
             * --------------------------------------------------
             * Footer
             * --------------------------------------------------
             */

            const footerHtml = watermark
                ? `
                <div style="
                    width: 100%;
                    padding: 6px 52px;
                    border-top: 1px solid #e5e7eb;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    font-size: 9px;
                    color: #9ca3af;
                    font-family: Helvetica Neue, Arial, sans-serif;
                    box-sizing: border-box;
                ">

                    <span>
                        Powered by ekazi
                    </span>

                    <div style="
                        display:flex;
                        align-items:center;
                        gap:6px;
                    ">

                        ${logoBase64
                    ? `
                                    <img
                                        src="${logoBase64}"
                                        style="
                                            height:12px;
                                            object-fit:contain;
                                        "
                                    />
                                `
                    : `
                                    <span style="
                                        font-weight:600;
                                        color:#6b7280;
                                    ">
                                        ekazi
                                    </span>
                                `
                }

                    </div>

                </div>
            `
                : '<span></span>';

            /**
             * --------------------------------------------------
             * Generate PDF
             * --------------------------------------------------
             */

            await page.pdf({
                path: filePath,

                format: 'A4',

                printBackground: true,

                displayHeaderFooter: true,

                headerTemplate: '<span></span>',

                footerTemplate: footerHtml,

                margin: {
                    top: '10mm',
                    bottom: '18mm',
                    left: '0mm',
                    right: '0mm',
                },
            });

            /**
             * --------------------------------------------------
             * Verify PDF
             * --------------------------------------------------
             */

            if (!fs.existsSync(filePath)) {
                throw new Error(
                    'PDF file was not generated',
                );
            }

            const stats =
                fs.statSync(filePath);

            if (stats.size <= 0) {
                throw new Error(
                    'Generated PDF is empty',
                );
            }

            console.log(
                'CV PDF generated:',
                filePath,
            );

            console.log(
                'PDF size:',
                stats.size,
                'bytes',
            );

            /**
             * --------------------------------------------------
             * Public URL
             * --------------------------------------------------
             */

            const fileUrl =
                `https://backend.ekazi.co.tz/api/applicant/cv/pdf/` +
                encodeURIComponent(fileName);

            /**
             * --------------------------------------------------
             * Save to cv_pdf
             * --------------------------------------------------
             */

            const cvPdf =
                this.cvPdfRepository.create({

                    applicant_id:
                        applicantId,

                    template: name,

                    file_name:
                        fileName,

                    file_path:
                        filePath,

                    file_url:
                        fileUrl,

                    mime_type:
                        'application/pdf',

                    file_size:
                        stats.size,

                });

            const savedCvPdf =
                await this.cvPdfRepository.save(
                    cvPdf,
                );

            console.log(
                'CV PDF saved to database:',
                savedCvPdf.id,
            );

            /**
             * --------------------------------------------------
             * Return
             * --------------------------------------------------
             */

            return {

                success: true,

                message:
                    'CV PDF generated and saved successfully',

                data: {

                    id:
                        savedCvPdf.id,

                    applicant_id:
                        applicantId,

                    file_name:
                        fileName,

                    file_path:
                        filePath,

                    file_url:
                        fileUrl,

                    mime_type:
                        'application/pdf',

                    file_size:
                        stats.size,

                    link:
                        fileUrl,

                },
            };

        } catch (error) {

            console.error(
                'PDF generation error:',
                error,
            );

            console.error(
                'MESSAGE:',
                error?.message,
            );

            console.error(
                'STACK:',
                error?.stack,
            );

            throw error;

        } finally {

            if (page) {
                await page
                    .close()
                    .catch(() => { });
            }

            await browser
                .close()
                .catch(() => { });
        }
    }

    async getCvPdf(applicantId: number) {
        const cv = await this.cvPdfRepository.findOne({
            where: {
                applicant_id: applicantId,
            },
            order: {
                id: 'DESC',
            },
        });

        if (!cv) {
            throw new NotFoundException(
                `CV PDF not found for applicant ${applicantId}`,
            );
        }

        return {
            success: true,
            message: 'CV PDF retrieved successfully',
            data: {
                id: cv.id,
                applicant_id: cv.applicant_id,
                template: cv.template,
                file_name: cv.file_name,
                file_url: cv.file_url,
                file_path: cv.file_path,
                mime_type: cv.mime_type,
                file_size: cv.file_size,
            },
        };
    }

    async createCoverLetterPdf({
        template,
        name,
        applicantId,
        watermark = true,
        logoBase64 = '',
        watermarkBase64 = '',
    }: CreateCvPdfInput & {
        watermark?: boolean;
        logoBase64?: string;
        watermarkBase64?: string;
    }) {
        if (!template || !name || !applicantId) {
            throw new Error(
                'Missing template, name, or applicantId',
            );
        }

        const browser = await chromium.launch({
            headless: true,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
            ],
        });

        let page;

        try {
            page = await browser.newPage();

            /**
             * --------------------------------------------------
             * Browser logs
             * --------------------------------------------------
             */

            page.on('console', (message) => {
                console.log(
                    `[CV BROWSER ${message.type()}]`,
                    message.text(),
                );
            });

            page.on('pageerror', (error) => {
                console.error(
                    '[CV PAGE ERROR]',
                    error,
                );
            });

            page.on('requestfailed', (request) => {
                console.error(
                    '[CV REQUEST FAILED]',
                    request.url(),
                    request.failure()?.errorText,
                );
            });

            /**
             * --------------------------------------------------
             * Applicant ID
             * --------------------------------------------------
             */

            await page.addInitScript(
                (id: number) => {
                    localStorage.setItem(
                        'applicantId',
                        String(id),
                    );
                },
                applicantId,
            );

            /**
             * --------------------------------------------------
             * Watermark CSS
             * --------------------------------------------------
             */

            const watermarkStyle =
                watermark && watermarkBase64
                    ? `
                    body::after {
                        content: "";
                        position: fixed;
                        top: 50%;
                        left: 50%;
                        transform: translate(-50%, -50%);
                        width: 1200px;
                        height: 100%;
                        background-image: url("${watermarkBase64}");
                        background-repeat: no-repeat;
                        background-size: contain;
                        background-position: center;
                        opacity: 0.07;
                        pointer-events: none;
                        z-index: 9999;
                    }
                `
                    : watermark
                        ? `
                        body::after {
                            content: "ekazi.co.tz";
                            position: fixed;
                            top: 50%;
                            left: 50%;
                            transform: translate(-50%, -50%);
                            font-size: 72px;
                            font-weight: 700;
                            color: #000;
                            opacity: 0.06;
                            pointer-events: none;
                            z-index: 9999;
                            white-space: nowrap;
                            font-family: Helvetica Neue, Arial, sans-serif;
                        }
                    `
                        : '';

            /**
             * --------------------------------------------------
             * File name
             * --------------------------------------------------
             */

            const sanitizedName = sanitize(name);

            const fileName =
                `${sanitizedName}_cv_${Date.now()}.pdf`;

            /**
             * --------------------------------------------------
             * PDF directory
             * --------------------------------------------------
             */

            const fileDir = path.join(
                process.cwd(),
                'uploads',
                'files',
            );

            if (!fs.existsSync(fileDir)) {
                fs.mkdirSync(fileDir, {
                    recursive: true,
                });
            }

            const filePath = path.join(
                fileDir,
                fileName,
            );

            /**
             * --------------------------------------------------
             * Render complete CV HTML
             * --------------------------------------------------
             *
             * template = complete HTML received
             * from frontend.
             */

            await page.setContent(
                `
            <!DOCTYPE html>

            <html>
                <head>

                    <meta charset="utf-8" />

                    <style>

                        * {
                            box-sizing: border-box;
                            margin: 0;
                            padding: 0;
                        }

                        body {
                            font-family: sans-serif;
                            background: #fff;
                        }

                        ${watermarkStyle}

                        /* Prevent content splitting */
                        p,
                        li,
                        h1,
                        h2,
                        h3,
                        h4 {
                            break-inside: avoid;
                            page-break-inside: avoid;
                        }

                        .experience-item,
                        .education-item,
                        .referee-item,
                        .cv-section {
                            break-inside: avoid;
                            page-break-inside: avoid;
                        }

                        h2,
                        h3,
                        h4 {
                            break-after: avoid;
                            page-break-after: avoid;
                        }

                    </style>

                </head>

                <body>

                    ${template}

                </body>

            </html>
            `,
                {
                    waitUntil: 'domcontentloaded',
                },
            );

            /**
             * --------------------------------------------------
             * Allow rendering
             * --------------------------------------------------
             */

            await page.waitForTimeout(1000);

            /**
             * --------------------------------------------------
             * Wait for images
             * --------------------------------------------------
             */

            await page.evaluate(async () => {

                const images =
                    Array.from(document.images);

                await Promise.all(
                    images.map((image) => {

                        if (image.complete) {
                            return Promise.resolve();
                        }

                        return new Promise<void>(
                            (resolve) => {

                                image.addEventListener(
                                    'load',
                                    () => resolve(),
                                    { once: true },
                                );

                                image.addEventListener(
                                    'error',
                                    () => resolve(),
                                    { once: true },
                                );

                            },
                        );

                    }),
                );

            });

            /**
             * --------------------------------------------------
             * Validate rendered CV
             * --------------------------------------------------
             */

            const bodyText =
                await page.locator('body').innerText();

            console.log(
                'CV HTML length:',
                template.length,
            );

            console.log(
                'Rendered CV body length:',
                bodyText.length,
            );

            if (!bodyText.trim()) {
                throw new Error(
                    'CV HTML template rendered empty content',
                );
            }

            /**
             * --------------------------------------------------
             * Print media
             * --------------------------------------------------
             *
             * Same behavior as old CV Builder.
             */

            await page.emulateMedia({
                media: 'print',
            });

            /**
             * --------------------------------------------------
             * Footer
             * --------------------------------------------------
             */

            const footerHtml = watermark
                ? `
                <div style="
                    width: 100%;
                    padding: 6px 52px;
                    border-top: 1px solid #e5e7eb;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    font-size: 9px;
                    color: #9ca3af;
                    font-family: Helvetica Neue, Arial, sans-serif;
                    box-sizing: border-box;
                ">

                    <span>
                        Powered by ekazi
                    </span>

                    <div style="
                        display:flex;
                        align-items:center;
                        gap:6px;
                    ">

                        ${logoBase64
                    ? `
                                    <img
                                        src="${logoBase64}"
                                        style="
                                            height:12px;
                                            object-fit:contain;
                                        "
                                    />
                                `
                    : `
                                    <span style="
                                        font-weight:600;
                                        color:#6b7280;
                                    ">
                                        ekazi
                                    </span>
                                `
                }

                    </div>

                </div>
            `
                : '<span></span>';

            /**
             * --------------------------------------------------
             * Generate PDF
             * --------------------------------------------------
             */

            await page.pdf({
                path: filePath,

                format: 'A4',

                printBackground: true,

                displayHeaderFooter: true,

                headerTemplate: '<span></span>',

                footerTemplate: footerHtml,

                margin: {
                    top: '10mm',
                    bottom: '18mm',
                    left: '0mm',
                    right: '0mm',
                },
            });

            /**
             * --------------------------------------------------
             * Verify PDF
             * --------------------------------------------------
             */

            if (!fs.existsSync(filePath)) {
                throw new Error(
                    'PDF file was not generated',
                );
            }

            const stats =
                fs.statSync(filePath);

            if (stats.size <= 0) {
                throw new Error(
                    'Generated PDF is empty',
                );
            }

            console.log(
                'CV PDF generated:',
                filePath,
            );

            console.log(
                'PDF size:',
                stats.size,
                'bytes',
            );

            /**
             * --------------------------------------------------
             * Public URL
             * --------------------------------------------------
             */

            const fileUrl =
                `https://backend.ekazi.co.tz/api/applicant/cover-letter/pdf/` +
                encodeURIComponent(fileName);

            /**
             * --------------------------------------------------
             * Save to cover letterpdf
             * --------------------------------------------------
             */

            const coverLetterPdf =
                this.coverLetterPdfRepository.create({
                    applicant_id: applicantId,
                    template: name,
                    file_name: fileName,
                    file_path: filePath,
                    file_url: fileUrl,
                    mime_type: 'application/pdf',
                    file_size: stats.size,
                });

            const savedCoverLetterPdf =
                await this.coverLetterPdfRepository.save(
                    coverLetterPdf,
                );

            console.log(
                'Cover Letter PDF saved to database:',
                savedCoverLetterPdf.id,
            );

            /**
             * --------------------------------------------------
             * Return
             * --------------------------------------------------
             */

            return {

                success: true,

                message:
                    'Cover Letter PDF generated and saved successfully',

                data: {

                    id:
                        savedCoverLetterPdf.id,

                    applicant_id:
                        applicantId,

                    file_name:
                        fileName,

                    file_path:
                        filePath,

                    file_url:
                        fileUrl,

                    mime_type:
                        'application/pdf',

                    file_size:
                        stats.size,

                    link:
                        fileUrl,

                },
            };

        } catch (error) {

            console.error(
                'PDF generation error:',
                error,
            );

            console.error(
                'MESSAGE:',
                error?.message,
            );

            console.error(
                'STACK:',
                error?.stack,
            );

            throw error;

        } finally {

            if (page) {
                await page
                    .close()
                    .catch(() => { });
            }

            await browser
                .close()
                .catch(() => { });
        }
    }




    getFilePath(
        fileName: string,
    ): string {

        const fileDir = path.join(
            process.cwd(),
            'uploads',
            'files',
        );

        const filePath =
            path.join(
                fileDir,
                fileName,
            );

        if (!fs.existsSync(filePath)) {
            throw new Error(
                'CV file not found',
            );
        }

        return filePath;
    }
}