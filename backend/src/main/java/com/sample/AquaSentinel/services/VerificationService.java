
package com.sample.AquaSentinel.services;

import java.io.IOException;
import java.io.InputStream;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;

import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;

import com.sample.AquaSentinel.models.LeakReport;

@Service
public class VerificationService {

    private final FileStorageService fileStorageService;

    public VerificationService(FileStorageService fileStorageService) {
        this.fileStorageService = fileStorageService;
    }

    public boolean verifyCompletion(LeakReport report) {

        if (report.getCompletionImagePath() == null ||
                report.getCompletionImagePath().isBlank()) {
            return false;
        }

        if (report.getCompletedAt() == null) {
            return false;
        }

        if (report.getTitle() == null ||
                report.getTitle().isBlank() ||
                report.getDescription() == null ||
                report.getDescription().isBlank() ||
                report.getLocation() == null ||
                report.getLocation().isBlank()) {
            return false;
        }

        try {
            Resource image = fileStorageService.loadImage(
                    report.getCompletionImagePath());

            if (!image.exists() || !image.isReadable()) {
                return false;
            }

            try (InputStream inputStream = image.getInputStream()) {
                BufferedImage bufferedImage =
                        ImageIO.read(inputStream);

                return bufferedImage != null &&
                        bufferedImage.getWidth() > 0 &&
                        bufferedImage.getHeight() > 0;
            }

        } catch (IOException | RuntimeException e) {
            return false;
        }
    }
}
