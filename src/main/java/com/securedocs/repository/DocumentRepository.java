package com.securedocs.repository;

import com.securedocs.model.Document;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DocumentRepository extends JpaRepository<Document, Long> {

    List<Document> findByOwnerUsername(String username);

    Optional<Document> findByIdAndOwnerUsername(Long id, String username);

    @Query(value = "SELECT * FROM documents WHERE title ILIKE CONCAT('%', :q, '%') "
            + "OR content ILIKE CONCAT('%', :q, '%')", nativeQuery = true)
    List<Document> searchAll(@Param("q") String q);

    @Query(value = "SELECT * FROM documents WHERE owner_id = :ownerId AND ("
            + "title ILIKE CONCAT('%', :q, '%') OR content ILIKE CONCAT('%', :q, '%'))", nativeQuery = true)
    List<Document> searchByOwner(@Param("q") String q, @Param("ownerId") Long ownerId);
}
