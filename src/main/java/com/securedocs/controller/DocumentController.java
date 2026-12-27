package com.securedocs.controller;

import com.securedocs.dto.DocumentRequest;
import com.securedocs.model.Document;
import com.securedocs.model.Role;
import com.securedocs.model.User;
import com.securedocs.repository.DocumentRepository;
import com.securedocs.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/documents")
public class DocumentController {

    private static final int MAX_QUERY_LENGTH = 100;

    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;

    public DocumentController(DocumentRepository documentRepository, UserRepository userRepository) {
        this.documentRepository = documentRepository;
        this.userRepository = userRepository;
    }

    @GetMapping
    public List<Document> listDocuments() {
        User user = currentUser();
        if (isAdmin(user)) {
            return documentRepository.findAll();
        }
        return documentRepository.findByOwnerUsername(user.getUsername());
    }

    @GetMapping("/{id}")
    public Document getDocument(@PathVariable Long id) {
        return findAccessibleDocument(id, currentUser());
    }

    @PostMapping
    public ResponseEntity<Document> createDocument(@RequestBody DocumentRequest request) {
        Document document = new Document();
        document.setTitle(request.title());
        document.setContent(request.content());
        document.setOwner(currentUser());
        return ResponseEntity.status(HttpStatus.CREATED).body(documentRepository.save(document));
    }

    @PutMapping("/{id}")
    public Document updateDocument(@PathVariable Long id, @RequestBody DocumentRequest request) {
        Document document = findAccessibleDocument(id, currentUser());
        document.setTitle(request.title());
        document.setContent(request.content());
        return documentRepository.save(document);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDocument(@PathVariable Long id) {
        Document document = findAccessibleDocument(id, currentUser());
        documentRepository.delete(document);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/search")
    public List<Document> searchDocuments(@RequestParam String q) {
        String query = q.trim();
        if (query.isEmpty() || query.length() > MAX_QUERY_LENGTH) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid search query");
        }
        User user = currentUser();
        if (isAdmin(user)) {
            return documentRepository.searchAll(query);
        }
        return documentRepository.searchByOwner(query, user.getId());
    }

    private Document findAccessibleDocument(Long id, User user) {
        if (isAdmin(user)) {
            return documentRepository.findById(id)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));
        }
        return documentRepository.findByIdAndOwnerUsername(id, user.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));
    }

    private boolean isAdmin(User user) {
        return user.getRole() == Role.ADMIN;
    }

    private User currentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return userRepository.findByUsername(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authenticated user not found"));
    }
}
