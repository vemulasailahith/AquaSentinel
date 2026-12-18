package com.sample.AquaSentinel.services;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.sample.AquaSentinel.DTO.Response.MediaResponse;
import com.sample.AquaSentinel.Enums.Role;
import com.sample.AquaSentinel.models.IssueMedia;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.models.WaterIssue;
import com.sample.AquaSentinel.repo.IssueMediaRepo;

@Service
public class MediaService {

    private static final long MAX_BYTES = 5L * 1024L * 1024L;
    private static final Map<String, String> EXTENSIONS = Map.of(
            "image/jpeg", ".jpg",
            "image/png", ".png",
            "image/webp", ".webp"
    );

    private final IssueMediaRepo mediaRepo;
    private final IssueService issueService;
    private final Path storageRoot;

    public MediaService(IssueMediaRepo mediaRepo,
                        IssueService issueService,
                        @Value("${app.media.dir:./.local/media}") String mediaDir) {
        this.mediaRepo = mediaRepo;
        this.issueService = issueService;
        this.storageRoot = Paths.get(mediaDir).toAbsolutePath().normalize();
    }

    @Transactional
    @PreAuthorize("isAuthenticated() and #actor.email == authentication.name")
    public MediaResponse upload(Long issueId, MultipartFile file, String purpose, User actor) {
        WaterIssue issue = issueService.getIssue(issueId);
        requireUploadPermission(issue, actor);

        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Choose a non-empty image file to upload");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new PayloadTooLargeException("Images must be no larger than 5 MB");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new BadRequestException("Could not read uploaded image");
        }
        if (bytes.length == 0) {
            throw new BadRequestException("Choose a non-empty image file to upload");
        }
        if (bytes.length > MAX_BYTES) {
            throw new PayloadTooLargeException("Images must be no larger than 5 MB");
        }

        String detectedType = detectImageMime(bytes, file.getContentType());
        if (detectedType == null) {
            throw new UnsupportedMediaTypeException("Choose a valid JPEG, PNG, or WebP image");
        }

        String normalizedPurpose = (purpose == null || purpose.isBlank())
                ? "REPORT"
                : WorkflowRules.value(purpose, WorkflowRules.MediaPurpose.class, "Purpose");

        String originalName = sanitizeName(file.getOriginalFilename(), detectedType);
        String filename = UUID.randomUUID() + EXTENSIONS.get(detectedType);
        Path target = storageRoot.resolve(filename).normalize();
        if (!target.startsWith(storageRoot)) {
            throw new BadRequestException("Invalid storage destination");
        }

        try {
            Files.createDirectories(storageRoot);
            Files.write(target, bytes);
        } catch (IOException e) {
            throw new IllegalStateException("Failed to store uploaded media", e);
        }

        IssueMedia media = new IssueMedia();
        media.setIssue(issue);
        media.setMediaType(detectedType);
        media.setPurpose(normalizedPurpose);
        media.setOriginalName(originalName);
        media.setStoragePath(filename);
        media.setFileSize((long) bytes.length);
        media.setUploadedBy(actor);
        media.setFileUrl("/api/media/pending/content");
        media = mediaRepo.save(media);
        media.setFileUrl("/api/media/" + media.getId() + "/content");
        media = mediaRepo.save(media);
        return toResponse(media);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated() and #viewer.email == authentication.name")
    public List<MediaResponse> listForIssue(Long issueId, User viewer) {
        WaterIssue issue = issueService.getIssue(issueId);
        issueService.requireIssueAccess(issue, viewer);
        return mediaRepo.findByIssueIdOrderByUploadedAtAscIdAsc(issueId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated() and #viewer.email == authentication.name")
    public MediaContent loadContent(Long mediaId, User viewer) {
        WorkflowRules.requirePositiveId(mediaId);
        IssueMedia media = mediaRepo.findById(mediaId)
                .orElseThrow(() -> new ResourceNotFoundException("Media " + mediaId + " was not found"));
        issueService.requireIssueAccess(media.getIssue(), viewer);

        Path file = storageRoot.resolve(media.getStoragePath()).normalize();
        if (!file.startsWith(storageRoot) || !Files.exists(file)) {
            throw new ResourceNotFoundException("Stored media file was not found");
        }
        try {
            return new MediaContent(media.getMediaType(), media.getOriginalName(), Files.readAllBytes(file));
        } catch (IOException e) {
            throw new IllegalStateException("Failed to read stored media", e);
        }
    }

    private void requireUploadPermission(WaterIssue issue, User actor) {
        boolean allowed = actor.getRole() == Role.COORDINATOR
                || (actor.getRole() == Role.REPORTER && issue.getReporter().getId().equals(actor.getId()))
                || (actor.getRole() == Role.TECHNICIAN && issue.getWorkOrder() != null
                        && issue.getWorkOrder().getTechnician().getId().equals(actor.getId()));
        if (!allowed) {
            throw new ForbiddenOperationException("You cannot upload attachments to this issue");
        }
    }

    private String detectImageMime(byte[] bytes, String declaredType) {
        String detected = null;
        if (bytes.length >= 3 && (bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF) {
            detected = "image/jpeg";
        } else if (bytes.length >= 8 && (bytes[0] & 0xFF) == 0x89 && bytes[1] == 0x50
                && bytes[2] == 0x4E && bytes[3] == 0x47 && bytes[4] == 0x0D
                && bytes[5] == 0x0A && bytes[6] == 0x1A && bytes[7] == 0x0A) {
            detected = "image/png";
        } else if (bytes.length >= 12 && bytes[0] == 'R' && bytes[1] == 'I'
                && bytes[2] == 'F' && bytes[3] == 'F' && bytes[8] == 'W'
                && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            detected = "image/webp";
        }
        if (detected == null) {
            return null;
        }
        if (declaredType != null && !declaredType.isBlank()
                && !"application/octet-stream".equalsIgnoreCase(declaredType)
                && !detected.equalsIgnoreCase(declaredType.trim())) {
            return null;
        }
        return detected;
    }

    private String sanitizeName(String originalName, String detectedType) {
        if (originalName == null || originalName.isBlank()) {
            return "upload" + EXTENSIONS.get(detectedType);
        }
        String base = Paths.get(originalName).getFileName().toString().replaceAll("[^a-zA-Z0-9._-]", "_");
        if (base.length() > 180) {
            base = base.substring(base.length() - 180);
        }
        return base.toLowerCase(Locale.ROOT).isEmpty() ? "upload" + EXTENSIONS.get(detectedType) : base;
    }

    private MediaResponse toResponse(IssueMedia media) {
        return new MediaResponse(
                media.getId(),
                media.getIssue().getId(),
                media.getFileUrl(),
                media.getMediaType(),
                media.getPurpose(),
                media.getOriginalName(),
                media.getFileSize(),
                media.getUploadedAt());
    }

    public record MediaContent(String mediaType, String originalName, byte[] bytes) { }
}
