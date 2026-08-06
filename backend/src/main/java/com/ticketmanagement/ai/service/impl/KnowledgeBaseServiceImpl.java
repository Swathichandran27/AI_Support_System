package com.ticketmanagement.ai.service.impl;

import com.ticketmanagement.ai.entity.KnowledgeBase;
import com.ticketmanagement.ai.repository.KnowledgeBaseRepository;
import com.ticketmanagement.ai.service.KnowledgeBaseService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class KnowledgeBaseServiceImpl implements KnowledgeBaseService {

    @Autowired
    private KnowledgeBaseRepository knowledgeBaseRepository;

    @Override
    public KnowledgeBase save(KnowledgeBase knowledgeBase) {
        if (knowledgeBaseRepository.existsByIssue(knowledgeBase.getIssue())) {
            return knowledgeBaseRepository.findByIssue(knowledgeBase.getIssue()).orElse(knowledgeBase);
        }
        return knowledgeBaseRepository.save(knowledgeBase);
    }

    @Override
    public List<KnowledgeBase> getAllKnowledge() {
        return knowledgeBaseRepository.findAll();
    }

    @Override
    public Optional<KnowledgeBase> getById(Long id) {
        return knowledgeBaseRepository.findById(id);
    }

    @Override
    public void delete(Long id) {
        knowledgeBaseRepository.deleteById(id);
    }
}