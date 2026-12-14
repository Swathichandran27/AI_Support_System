// package com.ticketmanagement.repository;

// import com.ticketmanagement.entity.ExecutionRequest;
// import com.ticketmanagement.entity.ExecutionStatus;

// import jakarta.persistence.LockModeType;

// import org.springframework.data.jpa.repository.JpaRepository;
// import org.springframework.data.jpa.repository.Lock;
// import org.springframework.data.jpa.repository.Query;
// import org.springframework.data.repository.query.Param;
// import org.springframework.stereotype.Repository;

// import java.time.LocalDateTime;
// import java.util.Collection;
// import java.util.List;
// import java.util.Optional;

// @Repository
// public interface ExecutionRequestRepository
//         extends JpaRepository<ExecutionRequest, Long> {

//     Optional<ExecutionRequest> findByRequestId(
//             String requestId
//     );

//     List<ExecutionRequest> findByTicket_IdOrderByCreatedAtDesc(
//             Long ticketId
//     );

//     List<ExecutionRequest> findByRequestedBy_IdOrderByCreatedAtDesc(
//             Long userId
//     );

//     List<ExecutionRequest> findByStatusOrderByCreatedAtAsc(
//             ExecutionStatus status
//     );

//     Optional<ExecutionRequest>
//     findFirstByDevice_IdAndStatusAndExpiresAtAfterOrderByCreatedAtAsc(
//             Long deviceId,
//             ExecutionStatus status,
//             LocalDateTime currentTime
//     );

//     boolean existsByTicket_IdAndStatusIn(
//             Long ticketId,
//             Collection<ExecutionStatus> statuses
//     );

//     @Lock(LockModeType.PESSIMISTIC_WRITE)
//     @Query("""
//             SELECT e
//             FROM ExecutionRequest e
//             WHERE e.requestId = :requestId
//             """)
//     Optional<ExecutionRequest> findByRequestIdForUpdate(
//             @Param("requestId") String requestId
//     );
// }
package com.ticketmanagement.repository;

import com.ticketmanagement.entity.ExecutionAction;
import com.ticketmanagement.entity.ExecutionRequest;
import com.ticketmanagement.entity.ExecutionStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface ExecutionRequestRepository
        extends JpaRepository<ExecutionRequest, Long> {

    Optional<ExecutionRequest> findByRequestId(
            String requestId
    );

    List<ExecutionRequest> findByTicket_IdOrderByCreatedAtDesc(
            Long ticketId
    );

    List<ExecutionRequest> findByRequestedBy_IdOrderByCreatedAtDesc(
            Long userId
    );

    List<ExecutionRequest> findByStatusOrderByCreatedAtAsc(
            ExecutionStatus status
    );

    Optional<ExecutionRequest>
    findFirstByDevice_IdAndStatusAndExpiresAtAfterOrderByCreatedAtAsc(
            Long deviceId,
            ExecutionStatus status,
            LocalDateTime currentTime
    );

    boolean existsByTicket_IdAndStatusIn(
            Long ticketId,
            Collection<ExecutionStatus> statuses
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT e
            FROM ExecutionRequest e
            WHERE e.requestId = :requestId
            """)
    Optional<ExecutionRequest> findByRequestIdForUpdate(
            @Param("requestId") String requestId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<ExecutionRequest>
    findFirstByDevice_IdAndStatusAndActionInAndExpiresAtAfterOrderByCreatedAtAsc(
            Long deviceId,
            ExecutionStatus status,
            Collection<ExecutionAction> actions,
            LocalDateTime currentTime
    );

    boolean existsByDevice_IdAndStatusIn(
            Long deviceId,
            Collection<ExecutionStatus> statuses
    );

    List<ExecutionRequest>
    findByDevice_IdAndStatusInAndExpiresAtLessThanEqual(
            Long deviceId,
            Collection<ExecutionStatus> statuses,
            LocalDateTime currentTime
    );
}