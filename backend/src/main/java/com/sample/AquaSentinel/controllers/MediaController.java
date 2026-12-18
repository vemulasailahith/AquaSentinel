package com.sample.AquaSentinel.controllers;

import java.util.List;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.sample.AquaSentinel.DTO.Response.MediaResponse;
import com.sample.AquaSentinel.services.CurrentUserService;
import com.sample.AquaSentinel.services.MediaService;

@RestController
@RequestMapping("/api")
public class MediaController {

    private final MediaService mediaService;
    private final CurrentUserService current;

    public MediaController(MediaService mediaService, CurrentUserService current) {
        this.mediaService = mediaService;
        this.current = current;
    }

    @PostMapping(value = "/issues/{id}/media", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<MediaResponse> upload(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "purpose", required = false) String purpose,
            Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(mediaService.upload(id, file, purpose, current.requireUser(authentication)));
    }

    @GetMapping("/issues/{id}/media")
    public List<MediaResponse> list(@PathVariable Long id, Authentication authentication) {
        return mediaService.listForIssue(id, current.requireUser(authentication));
    }

    @GetMapping("/media/{id}/content")
    public ResponseEntity<byte[]> content(@PathVariable Long id, Authentication authentication) {
        var media = mediaService.loadContent(id, current.requireUser(authentication));
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, media.mediaType())
                .header("X-Content-Type-Options", "nosniff")
                .body(media.bytes());
    }
}
