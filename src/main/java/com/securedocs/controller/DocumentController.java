package com.securedocs.controller;

import com.securedocs.dto.DocumentRequest;
import com.securedocs.model.Document;
import com.securedocs.model.User;
import com.securedocs.repository.DocumentRepository;
import com.securedocs.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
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

    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;
    private final EntityManager entityManager;

    public DocumentController(DocumentRepository documentRepository, UserRepository userRepository, EntityManager entityManager) {
        this.documentRepository = documentRepository;
        this.userRepository = userRepository;
        this.entityManager = entityManager;
    }

    @GetMapping
    public List<Document> listDocuments() {
        return documentRepository.findAll();
    }

    @GetMapping("/{id}")
    public Document getDocument(@PathVariable Long id) {
        return documentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));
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
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));
        document.setTitle(request.title());
        document.setContent(request.content());
        return documentRepository.save(document);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDocument(@PathVariable Long id) {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));
        documentRepository.delete(document);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/search")
    @Transactional(readOnly = true)
    @SuppressWarnings("unchecked")
    public List<Document> searchDocuments(@RequestParam String q) {
        String sql = "SELECT * FROM documents WHERE title LIKE '%" + q + "%' OR content LIKE '%" + q + "%'";
        return entityManager.createNativeQuery(sql, Document.class).getResultList();
    }

    private User currentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return userRepository.findByUsername(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authenticated user not found"));
    }
}
