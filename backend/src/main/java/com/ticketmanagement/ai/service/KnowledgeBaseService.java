package com.ticketmanagement.ai.service;

import com.ticketmanagement.ai.entity.KnowledgeBase;

import java.util.List;
import java.util.Optional;

public interface KnowledgeBaseService {

    KnowledgeBase save(KnowledgeBase knowledgeBase);

    List<KnowledgeBase> getAllKnowledge();

    Optional<KnowledgeBase> getById(Long id);

    void delete(Long id);

}