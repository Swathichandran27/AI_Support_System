package com.ticketmanagement.ai.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "knowledge_base", uniqueConstraints = @UniqueConstraint(columnNames = "issue"))
public class KnowledgeBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 150)
    private String issue;

    @Lob
    @Column(nullable = false)
    private String description;

    @Column(nullable = false, length = 50)
    private String category;

    @Column(nullable = false, length = 20)
    private String priority;

    @Column(name = "support_team", nullable = false, length = 100)
    private String supportTeam;

    @Lob
    @Column(nullable = false)
    private String resolution;

    public KnowledgeBase() {
    }

    public KnowledgeBase(Long id,
            String issue,
            String description,
            String category,
            String priority,
            String supportTeam,
            String resolution) {

        this.id = id;
        this.issue = issue;
        this.description = description;
        this.category = category;
        this.priority = priority;
        this.supportTeam = supportTeam;
        this.resolution = resolution;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getIssue() {
        return issue;
    }

    public void setIssue(String issue) {
        this.issue = issue;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getPriority() {
        return priority;
    }

    public void setPriority(String priority) {
        this.priority = priority;
    }

    public String getSupportTeam() {
        return supportTeam;
    }

    public void setSupportTeam(String supportTeam) {
        this.supportTeam = supportTeam;
    }

    public String getResolution() {
        return resolution;
    }

    public void setResolution(String resolution) {
        this.resolution = resolution;
    }
}