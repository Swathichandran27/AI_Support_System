package com.ticketmanagement.ai.repository;

import com.ticketmanagement.ai.entity.KnowledgeBase;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface KnowledgeBaseRepository extends JpaRepository<KnowledgeBase, Long> {

    java.util.List<KnowledgeBase> findAllByIdIn(java.util.List<Long> ids);

    java.util.Optional<KnowledgeBase> findByIssue(String issue);

    boolean existsByIssue(String issue);
}