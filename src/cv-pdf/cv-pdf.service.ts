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

    let page;

    try {
        page = await browser.newPage();

        /**
         * --------------------------------------------------
         * Frontend sends the complete HTML content.
         *
         * DO NOT:
         * - use /cv/print/${template}
         * - add <base>
         * - modify the frontend CV HTML
         *
         * The old cvbuilder_backend used the same approach:
         * page.setContent(html)
         * --------------------------------------------------
         */

        /**
         * Browser console logging
         */
        page.on('console', (message) => {
            console.log(
                `[CV BROWSER ${message.type()}]`,
                message.text(),
            );
        });

        /**
         * Browser JavaScript errors
         */
        page.on('pageerror', (error) => {
            console.error(
                '[CV PAGE ERROR]',
                error,
            );
        });

        /**
         * Failed network requests
         */
        page.on('requestfailed', (request) => {
            console.error(
                '[CV REQUEST FAILED]',
                request.url(),
                request.failure()?.errorText,
            );
        });

        /**
         * --------------------------------------------------
         * Set applicant ID
         * --------------------------------------------------
         *
         * Keep this because the previous PDF service
         * stored applicantId in localStorage.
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
         * File name
         * --------------------------------------------------
         *
         * template is HTML, so DON'T put template
         * inside the filename.
         */
        const sanitizedName = sanitize(name);

        const fileName =
            `${sanitizedName}_cv_${Date.now()}.pdf`;

        /**
         * --------------------------------------------------
         * PDF storage directory
         * --------------------------------------------------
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
         * Create directory if it doesn't exist.
         */
        if (!fs.existsSync(fileDir)) {
            fs.mkdirSync(fileDir, {
                recursive: true,
            });
        }

        /**
         * --------------------------------------------------
         * Render EXACT HTML received from frontend
         * --------------------------------------------------
         *
         * No HTML is generated or modified here.
         */
        await page.setContent(
            template,
            {
                waitUntil: 'domcontentloaded',
            },
        );

        /**
         * Give browser time to finish rendering.
         */
        await page.waitForTimeout(1000);

        /**
         * --------------------------------------------------
         * Wait for images
         * --------------------------------------------------
         *
         * This prevents the PDF from being generated
         * before frontend images finish loading.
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
         * Validate rendered content
         * --------------------------------------------------
         */
        const bodyText =
            await page.locator('body').innerText();

        console.log(
            'CV HTML length:',
            template.length,
        );

        console.log(
            'Rendered body length:',
            bodyText.length,
        );

        if (!bodyText.trim()) {
            throw new Error(
                'CV HTML template rendered empty content',
            );
        }

        /**
         * --------------------------------------------------
         * Use screen media
         * --------------------------------------------------
         *
         * Same behavior as the old pdf.service.js.
         */
        await page.emulateMedia({
            media: 'screen',
        });

        /**
         * --------------------------------------------------
         * Generate PDF
         * --------------------------------------------------
         *
         * Keep the PDF configuration compatible
         * with the old CV Builder.
         */
        await page.pdf({
            path: filePath,

            format: 'A4',

            printBackground: true,

            preferCSSPageSize: true,

            margin: {
                top: '10mm',
                bottom: '10mm',
                left: '0mm',
                right: '0mm',
            },
        });

        /**
         * --------------------------------------------------
         * Verify generated PDF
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
            'CV PDF generated successfully:',
            filePath,
        );

        console.log(
            'PDF size:',
            stats.size,
            'bytes',
        );

        /**
         * --------------------------------------------------
         * Public file URL
         * --------------------------------------------------
         */
        const fileUrl =
            `https://backend.ekazi.co.tz/api/applicant/cv/pdf/` +
            encodeURIComponent(fileName);

        /**
         * --------------------------------------------------
         * Save PDF information to database
         * --------------------------------------------------
         */
        const cvPdf =
            this.cvPdfRepository.create({
                applicant_id: applicantId,

                /**
                 * Store the ORIGINAL HTML
                 * received from frontend.
                 */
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

        /**
         * --------------------------------------------------
         * Response
         * --------------------------------------------------
         */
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
    } catch (error) {
        console.error(
            'CV PDF generation error:',
            error,
        );

        console.error(
            'CV PDF error message:',
            error?.message,
        );

        console.error(
            'CV PDF error stack:',
            error?.stack,
        );

        throw error;
    } finally {
        /**
         * Close page
         */
        if (page) {
            await page.close().catch(() => {});
        }

        /**
         * Close browser
         */
        await browser.close().catch(() => {});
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