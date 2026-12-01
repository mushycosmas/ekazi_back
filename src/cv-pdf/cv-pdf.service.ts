import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

import sanitize from '../utils/sanitize';
import { CvPdf } from 'src/entities/cv-pdf.entity';
import { CreateCoverLetterPdfDto } from './dto/create-cover-letter-pdf.dto';
import { CoverLetterPdf } from 'src/entities/cover-letter-pdf.entity';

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

        @InjectRepository(CoverLetterPdf)
        private readonly coverLetterPdfRepository: Repository<CoverLetterPdf>,


    ) { }

 async createPdf({
    template,
    name,
    applicantId,
}: CreateCvPdfInput) {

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

    try {
        const page = await browser.newPage();

        /**
         * Set applicant ID before frontend loads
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
         * Frontend CV print URL
         *
         * Example:
         * https://ekazi.co.tz/cv/print/modern?applicantId=37
         */
        const url =
            `https://ekazi.co.tz/cv/print/${encodeURIComponent(template)}` +
            `?applicantId=${encodeURIComponent(
                String(applicantId),
            )}`;

        console.log('CV PDF URL:', url);

        /**
         * Capture browser errors
         */
        page.on('console', (message) => {
            console.log(
                `[BROWSER ${message.type()}]`,
                message.text(),
            );
        });

        page.on('pageerror', (error) => {
            console.error(
                '[CV PAGE ERROR]',
                error,
            );
        });

        /**
         * Load frontend CV page
         */
        const response = await page.goto(url, {
            waitUntil: 'networkidle',
            timeout: 60000,
        });

        console.log(
            'CV response status:',
            response?.status(),
        );

        console.log(
            'Final page URL:',
            page.url(),
        );

        /**
         * Give React time to render
         */
        await page.waitForTimeout(3000);

        /**
         * Check body
         */
        const bodyText =
            await page.locator('body').innerText();

        console.log(
            'CV body length:',
            bodyText.length,
        );

        console.log(
            'CV body preview:',
            bodyText.substring(0, 500),
        );

        /**
         * IMPORTANT:
         * Take screenshot for debugging.
         *
         * Remove this later.
         */
        await page.screenshot({
            path: '/tmp/cv-preview.png',
            fullPage: true,
        });

        /**
         * Check if page is actually empty
         */
        if (!bodyText.trim()) {
            throw new Error(
                `CV print page rendered empty content. URL: ${url}`,
            );
        }

        /**
         * Use screen CSS
         */
        await page.emulateMedia({
            media: 'screen',
        });

        /**
         * Generate filename
         */
        const sanitizedName = sanitize(name);

        const sanitizedTemplate =
            sanitize(template);

        const fileName =
            `${sanitizedName}_${sanitizedTemplate}_${Date.now()}.pdf`;

        /**
         * PDF directory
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
         * Generate PDF
         */
        await page.pdf({
            path: filePath,
            format: 'A4',
            printBackground: true,
            preferCSSPageSize: true,

            margin: {
                top: '10mm',
                bottom: '10mm',
                left: '10mm',
                right: '10mm',
            },
        });

        /**
         * Verify PDF
         */
        if (!fs.existsSync(filePath)) {
            throw new Error(
                'PDF file was not generated',
            );
        }

        const stats =
            fs.statSync(filePath);

        if (stats.size === 0) {
            throw new Error(
                'Generated PDF file is empty',
            );
        }

        console.log(
            `CV PDF generated: ${filePath}`,
        );

        console.log(
            `CV PDF size: ${stats.size} bytes`,
        );

        /**
         * Public URL
         */
        const fileUrl =
            `https://backend.ekazi.co.tz/api/applicant/cv/pdf/` +
            encodeURIComponent(fileName);

        /**
         * Save database record
         */
        const cvPdf =
            this.cvPdfRepository.create({
                applicant_id: applicantId,
                template,
                file_name: fileName,
                file_path: filePath,
                file_url: fileUrl,
                mime_type: 'application/pdf',
                file_size: stats.size,
            });

        const savedCvPdf =
            await this.cvPdfRepository.save(
                cvPdf,
            );

        return {
            success: true,

            message:
                'CV PDF generated and saved successfully',

            data: {
                id: savedCvPdf.id,
                applicantId,
                template,
                fileName,
                fileSize: stats.size,
                link: fileUrl,
            },
        };

    } finally {
        await browser.close();
    }
}

    // async createPdf({
    //     template,
    //     name,
    //     applicantId,
    // }: CreateCvPdfInput) {

    //     if (!template || !name || !applicantId) {
    //         throw new Error(
    //             'Missing template, name, or applicantId',
    //         );
    //     }

    //     const browser = await chromium.launch({
    //         headless: true,
    //         args: [
    //             '--no-sandbox',
    //             '--disable-setuid-sandbox',
    //             '--disable-dev-shm-usage',
    //         ],
    //     });

    //     try {

    //         const page = await browser.newPage();

    //         const url =
    //             `https://ekazi.co.tz/cv/print/${template}` +
    //             `?applicantId=${encodeURIComponent(
    //                 String(applicantId),
    //             )}`;

    //         const sanitizedName = sanitize(name);

    //         const fileName =
    //             `${sanitizedName}_${template}_${Date.now()}.pdf`;

    //         /**
    //          * Physical directory
    //          *
    //          * uploads/files/
    //          */
    //         const fileDir = path.join(
    //             process.cwd(),
    //             'uploads',
    //             'files',
    //         );

    //         const filePath = path.join(
    //             fileDir,
    //             fileName,
    //         );

    //         /**
    //          * Create directory
    //          */
    //         if (!fs.existsSync(fileDir)) {
    //             fs.mkdirSync(fileDir, {
    //                 recursive: true,
    //             });
    //         }

    //         /**
    //          * Set applicant ID
    //          * before page loads.
    //          */
    //         await page.addInitScript(
    //             (id: number) => {
    //                 localStorage.setItem(
    //                     'applicantId',
    //                     String(id),
    //                 );
    //             },
    //             applicantId,
    //         );

    //         /**
    //          * Load CV
    //          */
    //         await page.goto(url, {
    //             waitUntil: 'networkidle',
    //             timeout: 60000,
    //         });

    //         /**
    //          * Wait for CV rendering
    //          */
    //         await page.waitForTimeout(3000);

    //         await page.emulateMedia({
    //             media: 'screen',
    //         });

    //         /**
    //          * Generate PDF
    //          */
    //         await page.pdf({
    //             path: filePath,
    //             format: 'A4',
    //             printBackground: true,
    //             preferCSSPageSize: true,
    //             margin: {
    //                 top: '10mm',
    //                 bottom: '10mm',
    //                 left: '10mm',
    //                 right: '10mm',
    //             },
    //         });

    //         /**
    //          * Check generated file
    //          */
    //         if (!fs.existsSync(filePath)) {
    //             throw new Error(
    //                 'PDF file was not generated',
    //             );
    //         }

    //         /**
    //          * Get file size
    //          */
    //         const stats =
    //             fs.statSync(filePath);

    //         /**
    //          * Public API URL
    //          */
    //         const fileUrl =
    //             `https://backend.ekazi.co.tz/api/applicant/cv/pdf/` +
    //             encodeURIComponent(fileName);

    //         /**
    //          * Save PDF metadata in database
    //          */
    //         const cvPdf =
    //             this.cvPdfRepository.create({
    //                 applicant_id: applicantId,
    //                 template,
    //                 file_name: fileName,
    //                 file_path: filePath,
    //                 file_url: fileUrl,
    //                 mime_type: 'application/pdf',
    //                 file_size: stats.size,
    //             });

    //         const savedCvPdf =
    //             await this.cvPdfRepository.save(
    //                 cvPdf,
    //             );

    //         /**
    //          * Return result
    //          */
    //         return {
    //             success: true,

    //             message:
    //                 'CV PDF generated and saved successfully',

    //             data: {
    //                 id: savedCvPdf.id,
    //                 applicantId,
    //                 template,
    //                 fileName,
    //                 fileSize: stats.size,
    //                 link: fileUrl,
    //             },
    //         };

    //     } finally {

    //         await browser.close();

    //     }
    // }


    async createCoverLetterPdf({
        name,
        applicantId,
    }: CreateCoverLetterPdfDto) {

        /**
         * Validate input
         */
        if (!name || !applicantId) {
            throw new Error(
                'Missing name or applicantId',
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

        try {

            const page = await browser.newPage();

            /**
             * Cover Letter print URL
             */
            const url =
                `https://ekazi.co.tz/cover-letter/print` +
                `?applicantId=${encodeURIComponent(
                    String(applicantId),
                )}`;

            /**
             * Sanitize applicant name
             */
            const sanitizedName = sanitize(name);

            /**
             * Generate unique file name
             */
            const fileName =
                `${sanitizedName}_cover_letter_${Date.now()}.pdf`;

            /**
             * Physical directory
             */
            const fileDir = path.join(
                process.cwd(),
                'uploads',
                'files',
            );

            const filePath = path.join(
                fileDir,
                fileName,
            );

            /**
             * Create directory if it does not exist
             */
            if (!fs.existsSync(fileDir)) {
                fs.mkdirSync(fileDir, {
                    recursive: true,
                });
            }

            /**
             * Set applicant ID before page loads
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
             * Load Cover Letter page
             */
            await page.goto(url, {
                waitUntil: 'networkidle',
                timeout: 60000,
            });

            /**
             * Wait for frontend rendering
             */
            await page.waitForTimeout(3000);

            /**
             * Use screen CSS
             */
            await page.emulateMedia({
                media: 'screen',
            });

            /**
             * Generate PDF
             */
            await page.pdf({
                path: filePath,
                format: 'A4',
                printBackground: true,
                preferCSSPageSize: true,

                margin: {
                    top: '10mm',
                    bottom: '10mm',
                    left: '10mm',
                    right: '10mm',
                },
            });

            /**
             * Check generated file
             */
            if (!fs.existsSync(filePath)) {
                throw new Error(
                    'Cover Letter PDF was not generated',
                );
            }

            /**
             * Get file size
             */
            const stats = fs.statSync(filePath);

            /**
             * Public download URL
             */
            const fileUrl =
                `https://backend.ekazi.co.tz/api/applicant/cover-letter/pdf/` +
                encodeURIComponent(fileName);

            /**
             * Save PDF metadata to database
             */
            const coverLetterPdf =
                this.coverLetterPdfRepository.create({
                    applicant_id: applicantId,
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

            /**
             * Return result
             */
            return {
                success: true,

                message:
                    'Cover Letter PDF generated and saved successfully',

                data: {
                    id: savedCoverLetterPdf.id,
                    applicantId,
                    fileName,
                    filePath,
                    fileSize: stats.size,
                    link: fileUrl,
                },
            };

        } finally {

            await browser.close();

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