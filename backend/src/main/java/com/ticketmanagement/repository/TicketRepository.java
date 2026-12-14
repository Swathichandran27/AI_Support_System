// package com.ticketmanagement.repository;

// import com.ticketmanagement.entity.Category;
// import com.ticketmanagement.entity.Priority;
// import com.ticketmanagement.entity.Status;
// import com.ticketmanagement.entity.Ticket;
// import com.ticketmanagement.entity.User;
// import org.springframework.data.domain.Page;
// import org.springframework.data.domain.Pageable;
// import org.springframework.data.jpa.repository.JpaRepository;
// import org.springframework.stereotype.Repository;

// @Repository
// public interface TicketRepository extends JpaRepository<Ticket, Long> {
//     Page<Ticket> findByCreatedBy(User createdBy, Pageable pageable);

//     Page<Ticket> findByAssignedTo(User assignedTo, Pageable pageable);

//     java.util.List<Ticket> findAllByCreatedBy(User createdBy);

//     java.util.List<Ticket> findAllByAssignedTo(User assignedTo);

//     long countByStatus(Status status);

//     long countByCategory(Category category);

//     long countByPriority(Priority priority);

//     long countByAssignedTo(User assignedTo);

//     long countByDuplicateOfTicketId(Long duplicateOfTicketId);

//     java.util.List<Ticket> findByDuplicateOfTicketId(Long duplicateOfTicketId);
// }


package com.ticketmanagement.repository;

import com.ticketmanagement.entity.Category;
import com.ticketmanagement.entity.Priority;
import com.ticketmanagement.entity.Status;
import com.ticketmanagement.entity.Ticket;
import com.ticketmanagement.entity.User;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TicketRepository extends JpaRepository<Ticket, Long> {

    Page<Ticket> findByCreatedBy(
            User createdBy,
            Pageable pageable
    );

    Page<Ticket> findByAssignedTo(
            User assignedTo,
            Pageable pageable
    );

    java.util.List<Ticket> findAllByCreatedBy(User createdBy);

    java.util.List<Ticket> findAllByAssignedTo(User assignedTo);

    long countByStatus(Status status);

    long countByCategory(Category category);

    long countByPriority(Priority priority);

    long countByAssignedTo(User assignedTo);

    long countByDuplicateOfTicketId(Long duplicateOfTicketId);

    java.util.List<Ticket> findByDuplicateOfTicketId(
            Long duplicateOfTicketId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT t
            FROM Ticket t
            WHERE t.id = :ticketId
            """)
    Optional<Ticket> findByIdForUpdate(
            @Param("ticketId") Long ticketId
    );
}